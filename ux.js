function sendThoughts(game = null) {
  const categories = [
    ["design", "Dizajn"],
    ["play", "Gameplay"],
    ["bug", "Greška"],
    ["idea", "Predlog"],
    ["other", "Ostalo"],
  ];
  const d =
    sheet(`<form id="thoughts"><small>${game ? duelModes[game][0] : "Buzzer Rivals"}</small><h2>Pošalji utisak</h2>
 <p>Utisak je privatan i neće biti objavljen.</p>
 <fieldset><legend>Kako ti se dopada igra?</legend><div class="ratings">${["😞", "🙁", "😐", "🙂", "😍"].map((s, i) => '<label><input required type="radio" name="rating" value="' + (i + 1) + '" aria-label="' + (i + 1) + '/5">' + s + "</label>").join("")}</div></fieldset>
 <fieldset><legend>Kategorija</legend><div class="categories">${categories.map(([k, v]) => '<label><input required type="radio" name="category" value="' + k + '">' + v + "</label>").join("")}</div></fieldset>
 <label>Komentar<textarea name="comment" required rows="4" maxlength="1000"></textarea></label>
 <div class="row"><span role="status"></span><output>0/1000</output></div><button class="go">Pošalji utisak</button></form>`);
  const form = d.querySelector("form"),
    status = form.querySelector("[role=status]"),
    button = form.querySelector("button");
  form.comment.oninput = () => {
    form.querySelector("output").textContent =
      form.comment.value.length + "/1000";
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    const payload = Object.fromEntries(new FormData(form));
    if (!payload.comment.trim()) {
      form.comment.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "Slanje…";
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          rating: Number(payload.rating),
          game,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 429) {
        status.textContent = "Sačekaj minut pre sledećeg utiska.";
        return;
      }
      if (!res.ok || !(await res.json()).ok) throw Error();
      form.innerHTML =
        '<h2 role="status">Hvala na utisku!</h2><button class="go" type="button">Zatvori</button>';
      form.querySelector("button").onclick = () => d.close();
    } catch {
      status.textContent = "Slanje nije uspelo. Pokušaj ponovo.";
    } finally {
      button.disabled = false;
    }
  };
}
