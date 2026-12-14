export function createProfile(request, getSession) {
  const el = (id) => document.getElementById(id);
  // The profile only stores a private object name. Never trust arbitrary URLs in user metadata.
  let avatarUrl, avatarTask;
  const picker = el("choose-avatar");
  function showPhoto(blob) {
    if (avatarUrl) URL.revokeObjectURL(avatarUrl);
    avatarUrl = blob ? URL.createObjectURL(blob) : null;
    document.querySelectorAll(".member-avatar").forEach((icon) => {
      icon.replaceChildren();
      if (avatarUrl) {
        const img = new Image();
        img.alt = "";
        img.src = avatarUrl;
        icon.append(img);
      }
    });
  }
  function startPhotoTask() {
    avatarTask?.abort();
    avatarTask = new AbortController();
    return avatarTask.signal;
  }
  async function profile(slot) {
    const signal = startPhotoTask();
    showPhoto(null);
    picker.disabled = false;
    picker.value = "";
    el("avatar-status").textContent = "";
    el("account-name").textContent = slot === 1 ? "ウェン" : slot === 2 ? "ゆうか" : "";
    el("member-toggle").setAttribute("aria-label", slot ? "マイページ" : "ログイン");
    if (!slot) return;
    try {
      const token = getSession().token;
      const user = await request("/auth/v1/user", { token, signal });
      const name = user.user_metadata?.duo_avatar;
      if (!/^[a-f0-9-]{36}\.jpg$/.test(name)) return;
      const blob = await request("/storage/v1/object/authenticated/duo-photos/" + name, {
        token,
        signal,
        binary: true,
      });
      if (!signal.aborted) showPhoto(blob);
    } catch {
      if (!signal.aborted) el("avatar-status").textContent = "写真を読み込めませんでした。";
    }
  }
  picker.addEventListener("change", async () => {
    const file = picker.files[0];
    if (!file || !getSession()) return;
    const signal = startPhotoTask();
    const status = el("avatar-status");
    picker.disabled = true;
    picker.value = "";
    status.textContent = "保存中…";
    const src = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 384;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      canvas
        .getContext("2d")
        .drawImage(
          img,
          (img.naturalWidth - side) / 2,
          (img.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          384,
          384,
        );
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.91));
      if (!blob || signal.aborted) throw new Error();
      const name = crypto.randomUUID() + ".jpg";
      await request("/storage/v1/object/duo-photos/" + name, {
        method: "POST",
        token: getSession().token,
        signal,
        body: blob,
      });
      await request("/auth/v1/user", {
        method: "PUT",
        token: getSession().token,
        signal,
        body: { data: { duo_avatar: name } },
      });
      if (!signal.aborted) {
        showPhoto(blob);
        status.textContent = "写真を保存しました。";
      }
    } catch {
      if (!signal.aborted)
        status.textContent = "保存できませんでした。JPEG または PNG でお試しください。";
    } finally {
      URL.revokeObjectURL(src);
      if (!signal.aborted) picker.disabled = false;
    }
  });
  return profile;
}
