import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Public client configuration. The publishable key is designed for browser use.
// Keep service_role / secret keys out of this file.
const SUPABASE_URL = "https://qceimjoahhbdafxddfxj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_bqz7SUQrCMOVyt6HaQFRLg_6_tV4WUh";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = (id) => document.getElementById(id);
const form = $("registerForm");
const registerButton = $("registerButton");
const registerMessage = $("registerMessage");
const rosterList = $("rosterList");
const adminPanel = $("adminPanel");
let currentAdmin = null;

function message(el, text, error = false) {
  el.textContent = text;
  el.classList.toggle("error", error);
}
function setCapacity(count, closed = false) {
  const safeCount = Math.min(32, Number(count) || 0);
  $("registeredCount").textContent = safeCount;
  $("rosterCount").textContent = safeCount;
  $("remainingCount").textContent = closed ? "التسجيل مغلق حالياً" : `متبقي ${32-safeCount} مقعداً`;
  $("progressBar").style.width = `${(safeCount / 32) * 100}%`;
  registerButton.disabled = closed || safeCount >= 32;
  registerButton.querySelector("span").textContent = closed ? "التسجيل مغلق" : safeCount >= 32 ? "اكتملت المقاعد" : "تأكيد التسجيل";
}
async function loadPublicData() {
  const [{ data: statusData, error: statusError }, { data: names, error: namesError }] = await Promise.all([
    supabase.rpc("public_tournament_status"),
    supabase.rpc("public_player_roster")
  ]);
  if (statusError) throw statusError;
  if (namesError) throw namesError;
  const status = statusData || {};
  setCapacity(status.registered_count, status.registration_closed);
  rosterList.innerHTML = "";
  if (!names?.length) {
    const li = document.createElement("li");
    li.className = "empty-row";
    li.textContent = "كن أول من يحجز مقعده!";
    rosterList.appendChild(li);
  } else {
    names.forEach((player) => {
      const li = document.createElement("li");
      li.textContent = player.display_name;
      rosterList.appendChild(li);
    });
  }
}
function translateRegistrationStatus(status) {
  const map = {
    ok: "تم حجز مقعدك بنجاح! أهلاً بك في كأس الأبطال 🏆",
    closed: "عذراً، التسجيل مغلق أو اكتملت المقاعد الـ32.",
    duplicate_name: "هذا الاسم مسجل من قبل. تواصل مع المشرف إذا كان هناك خطأ.",
    duplicate_phone: "رقم واتساب هذا مستخدم في تسجيل سابق.",
    duplicate: "الاسم أو رقم واتساب مسجل مسبقاً.",
    invalid_name: "اكتب اسماً من حرفين إلى 24 حرفاً.",
    invalid_phone: "تحقق من رقم واتساب وأدخله بشكل صحيح."
  };
  return map[status] || "تعذر إتمام التسجيل. حاول مجدداً أو تواصل مع المشرف.";
}
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  registerButton.disabled = true;
  message(registerMessage, "جارٍ تأكيد الحجز…");
  try {
    const name = $("playerName").value.trim();
    const whatsapp = $("playerWhatsapp").value.trim();
    const { data, error } = await supabase.rpc("register_champion", { p_name: name, p_whatsapp: whatsapp });
    if (error) throw error;
    const result = data || {};
    const success = result.status === "ok";
    message(registerMessage, translateRegistrationStatus(result.status), !success);
    if (success) {
      form.reset();
      await loadPublicData();
    } else {
      await loadPublicData().catch(() => {});
    }
  } catch (error) {
    message(registerMessage, `حدث خطأ في الاتصال: ${error.message || "حاول مجدداً"}`, true);
  } finally {
    registerButton.disabled = false;
    try { await loadPublicData(); } catch {}
  }
});

$("adminToggle").addEventListener("click", () => {
  adminPanel.hidden = !adminPanel.hidden;
  adminPanel.scrollIntoView({ behavior: "smooth", block: "start" });
});
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const loginMessage = $("loginMessage");
  message(loginMessage, "جارٍ تسجيل الدخول…");
  const { data, error } = await supabase.auth.signInWithPassword({
    email: $("adminEmail").value.trim(),
    password: $("adminPassword").value
  });
  if (error) {
    message(loginMessage, "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.", true);
    return;
  }
  currentAdmin = data.user;
  await showAdmin();
});
$("logoutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  currentAdmin = null;
  $("adminControls").hidden = true;
  $("adminLoginArea").hidden = false;
  message($("loginMessage"), "تم تسجيل الخروج.");
});
async function showAdmin() {
  const { data, error } = await supabase.rpc("is_cup_admin");
  if (error || data !== true) {
    await supabase.auth.signOut();
    currentAdmin = null;
    message($("loginMessage"), "هذا الحساب غير مضاف كمشرف في قاعدة البيانات.", true);
    return;
  }
  $("adminLoginArea").hidden = true;
  $("adminControls").hidden = false;
  await loadAdminRoster();
}
async function loadAdminRoster() {
  const body = $("adminRoster");
  body.innerHTML = '<tr><td colspan="5">جارٍ تحميل البيانات…</td></tr>';
  const { data, error } = await supabase.rpc("admin_player_roster");
  if (error) {
    body.innerHTML = '<tr><td colspan="5">تعذر تحميل القائمة.</td></tr>';
    message($("adminMessage"), error.message, true);
    return;
  }
  body.innerHTML = "";
  if (!data?.length) {
    body.innerHTML = '<tr><td colspan="5">لا يوجد مشاركون حتى الآن.</td></tr>';
    return;
  }
  data.forEach((player, index) => {
    const tr = document.createElement("tr");
    const values = [String(index + 1), player.display_name, player.whatsapp, new Date(player.created_at).toLocaleString("ar-DZ")];
    values.forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });
    const action = document.createElement("td");
    const del = document.createElement("button");
    del.className = "delete-button";
    del.type = "button";
    del.textContent = "حذف";
    del.addEventListener("click", async () => {
      if (!confirm(`هل تريد حذف تسجيل ${player.display_name}؟`)) return;
      const { error: deleteError } = await supabase.rpc("admin_delete_player", { p_id: player.id });
      if (deleteError) {
        message($("adminMessage"), deleteError.message, true);
      } else {
        message($("adminMessage"), "تم حذف التسجيل.");
        await loadAdminRoster();
        await loadPublicData();
      }
    });
    action.appendChild(del);
    tr.appendChild(action);
    body.appendChild(tr);
  });
}
async function setRegistrationClosed(closed) {
  const { data, error } = await supabase.rpc("admin_set_registration_closed", { p_closed: closed });
  if (error || data !== true) {
    message($("adminMessage"), error?.message || "تعذر تغيير حالة التسجيل.", true);
    return;
  }
  message($("adminMessage"), closed ? "تم إغلاق التسجيل." : "تم فتح التسجيل.");
  await loadPublicData();
}
$("closeRegistration").addEventListener("click", () => setRegistrationClosed(true));
$("openRegistration").addEventListener("click", () => setRegistrationClosed(false));
$("refreshAdmin").addEventListener("click", async () => { await loadAdminRoster(); await loadPublicData(); });

supabase.auth.getSession().then(async ({ data }) => {
  if (data.session?.user) {
    currentAdmin = data.session.user;
    await showAdmin();
  }
});
supabase.auth.onAuthStateChange((_event, session) => {
  if (!session) {
    $("adminControls").hidden = true;
    $("adminLoginArea").hidden = false;
  }
});
loadPublicData().catch((error) => {
  setCapacity(0, true);
  rosterList.innerHTML = '<li class="empty-row">تعذر الاتصال بقاعدة البيانات. تحقق من إعدادات Supabase.</li>';
  message(registerMessage, error.message || "تعذر تحميل بيانات البطولة.", true);
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
