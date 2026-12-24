---
name: browser-forms
description: Fill and submit real web forms (ATS, signup, checkout-free admin forms) through Chrome DevTools Protocol. Use when the user asks to fill a form on a site they are logged into in the CDP Chrome, or gives a form URL.
---

# Filling web forms through CDP

Tool: `node tools/cdpx.mjs` (Chrome started with `--remote-debugging-port=9222`, a dedicated profile).

## Hard rules

- **One window per agent.** Start with `cdpx.mjs newwin <url>`, keep the printed tab id and pass `TAB=<id>` to every command. Never touch tabs you did not open: another agent may be working there.
- **Captchas and Cloudflare are passed by the human.** Never click a challenge widget. Stop, leave the tab open, report which tab is waiting.
- **No invented data.** Every value comes from the reference table the task gives you. If a required field asks for something that is not there, fill everything else and ask.
- **Submit only with an explicit go-ahead** for outward-facing actions (applications, messages, payments). Payment and paid-plan consents are never ticked by the agent.
- **Close what you opened** when the step is done.

## Run order

1. `cdpx.mjs fields` - list visible inputs with name / id / label / required.
2. Upload files first (`cdpx.mjs upload "<css>" <file>`): many forms re-render after a resume upload and wipe earlier values.
3. Fill text by label (`cdpx.mjs fill "<label start>" "<value>"`), selects by clicking the visible option.
4. Verify: read every value back with `eval`, take a `shot`, compare with the source table. Email and phone are the fields that most often come back wrong.
5. Submit, then wait for proof: a confirmation URL or text ("Thank you for applying", `/applied`, `/confirmation`). No proof = not done.

## Gotchas collected from real runs

- React-controlled inputs ignore `el.value = x`. Use focus + `Input.insertText`, or the native value setter followed by `input`, `change` and `blur` events.
- Custom dropdowns (react-select, Workday, Greenhouse): open with a real mouse click, then click the visible `[role=option]`. If a click does nothing, dispatch `pointerdown/mousedown/pointerup/mouseup/click` on the option.
- Phone widgets (intl-tel-input): typing the full `+<country code>` number with real key events switches the country flag; selecting the flag by script often does not.
- Real mouse clicks on a background tab are ignored. `cdpx.mjs activate` first.
- Multi-step wizards with sessions (Workday): a session can expire between steps; after re-login check that earlier steps kept their answers before continuing.
- Short-answer fields may silently truncate (`maxLength` 127/255). Read `maxLength` before inserting long text.
