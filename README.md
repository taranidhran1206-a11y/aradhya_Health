<p align="center">
  <img src="assets/logo.png" width="240" alt="Aradhya Health logo: a gold-and-blue silhouette of a woman holding a blue flame, surrounded by DNA strands, heartbeat lines and charts">
</p>

<h1 align="center">Aradhya Health</h1>

<p align="center"><b>Understand your health records, without giving them away.</b></p>

---

> [!WARNING]
> **Still early in development.** Aradhya Health is not ready for real patients or production use yet.

Aradhya Health is a health companion built around Aradhya. She reads your lab reports and medical letters, explains them in plain words, keeps track of your results over time, and helps you decide when to see a doctor.

Before she does any of that, she removes the details that say who you are. That happens on your own phone, and you see exactly what was taken out.

## Why

Health records are the most personal data most people have. Most AI tools want the raw file, with your name, IC number and address still in it. Aradhya Health works the other way round: personal details come out first, on your phone, and only what's needed to explain the results is ever sent anywhere.

## What she'll do

- **Remove what's personal.** She finds names, MyKad numbers, phone numbers, addresses, lab reference numbers and dates of birth in a report and takes them out. You check the list before anything leaves your phone, and you choose what stays, such as the test date so results can be compared. This part also runs on its own as `ara deid`.
- **Explain reports in plain words.** For lab results, letters and scan reports, she tells you what each value means, which ones are outside the healthy range, and what that pattern is often linked to.
- **Track results over time.** She lines up the same test across months, so a slow change, like haemoglobin falling since March, shows up early.
- **Check symptoms.** In a short conversation she asks the right follow-up questions. If anything is a warning sign that means "call 999 now", she says so straight away. Otherwise she suggests whether to see a GP and what to tell them.
- **Prepare you for the doctor.** Each explanation ends with questions worth asking at your next appointment, and a summary you can show them.

## The app

<p align="center">
  <img src="docs/app-screens.png" alt="Five phone screens of the Aradhya Health app: welcome, today, removing personal details from a lab report, a blood test explained in plain words, and a symptom check">
</p>

These are concept screens. From left to right:
1. **Welcome**
2. **Today:** your latest report, a results trend and reminders
3. **Removing personal details:** shown on a lab report before it's sent
4. **An explained blood test:** each result shown against its healthy range
5. **A symptom check:** with the call-999 warning signs up front

The patient and all the results shown are made up.

## How it will work

1. You take a photo of a report or pick a PDF. It's turned into text on your phone.
2. The de-identifier removes everything that identifies you. You see the list and can change it. The original photo never leaves your phone.
3. Only the de-identified text is sent to the language model that writes the explanation.
4. The answer comes back to your phone, which is the only place your personal details are joined back to it.
5. Your records are stored on the phone, encrypted. They're shared with a doctor only when you choose to.

## The code

- **[Frontend](frontend/)**: the phone app, built with Expo (React Native), TypeScript and Expo Router.
- **[Backend](backend/)**: the API, built with Python and FastAPI.

What works so far: you paste the text of a lab report into the app. It finds your name, MyKad, phone number, address and lab reference number on the phone, shows you the list, and lets you keep any of them. Then it sends only the de-identified text to the backend. The backend checks each result against the healthy range printed on the report and sends back plain-words results and questions for your doctor. If the text still looks like it identifies someone, the backend refuses it.

The language model isn't connected yet. For now, results are explained with simple range checks. Photos, PDFs and saving records on the phone come next.

### Run it locally

You need [uv](https://docs.astral.sh/uv/) and Node.js 22.18 or newer. Use two terminals.

```sh
# 1. Backend, on http://localhost:8000 (API docs at /docs)
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

```sh
# 2. App
cd frontend
npm install
npm run web        # in the browser; or `npm start` and scan the QR code with Expo Go
```

To use a phone or an Android emulator, copy `frontend/.env.example` to `frontend/.env` and set `EXPO_PUBLIC_API_URL` to an address the device can reach.

### Checks

```sh
cd backend  && uv run pytest && uv run ruff check .
cd frontend && npm test && npm run typecheck && npm run lint
```

CI runs all of these on every push.

## Not a doctor

Aradhya Health explains health information. It doesn't diagnose or treat anyone, and it doesn't replace a doctor. In Malaysia, software meant to diagnose is regulated as a medical device under the Medical Device Act 2012 (Act 737). So any diagnosing feature would first need clinical testing and registration with the Medical Device Authority.

**In an emergency, call 999.**

## Roadmap

- [x] App concept and screens
- [x] App and backend foundations: paste a report, remove personal details on the phone, check results against the report's own ranges
- [ ] De-identifier for Malaysian reports (MyKad, phone and address formats), tested on sample reports
- [ ] Report reader: photo or PDF to text, on the phone
- [ ] Plain-words explanations against reference ranges
- [ ] Results over time
- [ ] Symptom check, with warning-sign rules reviewed by clinicians
- [ ] Android app, then iOS

## Part of the Aradhya family

- **Aradhya:** the personal AI assistant this all grew from.
- **[Aradhya Code](https://github.com/taranidhran1206-a11y/aradhya-cli):** her coding assistant for the terminal.

## Who's building it

Built by Tarani ([taranidhran1206-a11y](https://github.com/taranidhran1206-a11y)).

## License

No license has been chosen yet, so all rights are reserved for now.
