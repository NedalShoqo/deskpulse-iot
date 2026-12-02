# DeskPulse · Web Dashboard Preview

DeskPulse helps students and employees notice long stretches of sitting. A pressure pad keeps track of seated time, including quiet activities like reading. When the session reaches a chosen limit, a light on the desk reminds the user to stand. This web preview shows how the desk works and lets you try a complete session with sample sensor readings.

**Preview status.** The simulation runs in the browser. Refreshing the dashboard restores the original sample readings and session history. Connecting the shared ESP32 firmware over Wi-Fi is a separate integration step.

## Run locally

The quickest way to start is to open `index.html` in a browser, then select **Open dashboard**. Keep the files together in the `Web Dashboard preview` folder so the introduction can load its image, styles and interactions.

To serve the preview from VS Code on Windows, open a PowerShell terminal at the root of the `deskpulse-iot` repository and run the following commands with Python 3 installed.

```powershell
cd "Web Dashboard preview"
py -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/) in your browser. Press **Ctrl+C** in the terminal to stop the server. If VS Code is already open inside `Web Dashboard preview`, run just the second command.

## Explore the desk

The introduction has an interactive desk model. Select a point on the model or use **Next part** to see where a component sits and what it contributes to the dashboard.

| Component | What it tells you | What the preview shows |
| --- | --- | --- |
| Seat pressure pad | Whether the chair is occupied | The sitting timer continues even when movement and typing are idle. Standing ends the session. |
| Chair movement sensor | Whether someone shifts near the chair | The movement card switches between **Detected** and **Still**. |
| Piezo sensor under the keyboard | How much the keyboard vibrates in a 10-second window | The typing card shows the vibration count and an **Idle**, **Low** or **High** activity level. |
| Temperature and light sensors | How the workspace conditions change | Two cards show room temperature in °C and ambient light in lux. |
| Break reminder LED | When seated time reaches the selected limit | The reminder card shows **Break due**. The available limits are 30, 45 and 60 minutes, with 45 minutes selected initially. |

## Try a complete session

1. Select **Open dashboard**. The preview opens partway through a sample seated session.
2. Open **Demo controls**, choose **Quiet reading** and set **Chair movement** to **Still**. Select **Done**. The typing card shows **Idle**, while the sitting timer keeps counting.
3. Open **Demo controls** again and select **Simulate break due**. The timer advances to the sitting limit and the reminder card shows **Break due**.
4. Select **Simulate standing**. The chair status changes to **Away**, the reminder pauses, and a completed session appears at the top of **Recent sessions**.
5. Open **Session history**. The new row includes the start and end times, seated duration and **Reminder triggered**. To try an early break, return to **Overview**, select **Simulate sitting**, then **Simulate standing** before the limit. That row shows **Within limit**.

### Typing activity examples

Use **Demo controls** to switch between the four keyboard samples. The preview classifies 0–1 vibrations as **Idle**, 2–5 as **Low**, and 6 or more as **High** per 10-second window.

| Sample | Vibrations in 10 seconds | Displayed activity |
| --- | ---: | --- |
| Quiet reading | 0 | Idle |
| Single desk bump | 1 | Idle |
| Slow typing | 3 | Low |
| Fast typing | 6 | High |

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Entry page with the desk model and a walkthrough of a sitting session. |
| `introduction.css` and `introduction.js` | Layout, clickable component markers and their descriptions. |
| `dashboard.html` | Dashboard layout, sample data, controls, timer and in-memory session history. |
| `desk-model.webp` | Desk illustration used by the introduction. |
| `deskpulse-logo.svg`, `deskpulse-logo.png` and `deskpulse-icon.svg` | Project logo and browser tab icon. |
