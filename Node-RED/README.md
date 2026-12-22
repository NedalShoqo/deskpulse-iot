# DeskPulse | Node-RED monitor

The monitor reads the latest ThingSpeak entry every 10 seconds, checks six sensor fields and records warnings, failures and recoveries. Open the [local dashboard](http://127.0.0.1:1880/deskpulse) on the computer running Node-RED.

## Run a new copy

If DeskPulse is already running, open its dashboard directly. Importing a second copy would duplicate the routes and polling timer.

1. Use a computer with Node.js and Node-RED installed. The flow uses built-in nodes. The dashboard is embedded in [flows.json](flows.json).
2. For a local demo, run `node-red` in a fresh terminal with `DP_CHANNEL_ID` unset. For live monitoring, set the variables below in PowerShell before starting Node-RED.
3. In the [editor](http://127.0.0.1:1880), select **Import**, choose **flows.json** and click **Deploy**. Open the dashboard in the same browser.
4. For a local demo, select **Healthy**, **Hot + bright**, **No update** and **Healthy** in order. In live mode, use the sensor simulation. The demo controls are disabled while a channel is configured.

### Live settings for a new installation

Replace the placeholders locally. Omit the key line for a public channel. Keep keys out of the repository.

```powershell
$env:DP_CHANNEL_ID = "YOUR_CHANNEL_ID"
$env:DP_READ_KEY = "YOUR_PRIVATE_CHANNEL_READ_KEY"
node-red
```

The optional `DP_BREAK_SEC` variable controls the sitting reminder. Its default is 3 seconds for a short demo. Set it to 1800 before startup for a 30-minute reminder. It does not affect the 120-second stale reading threshold.

| ThingSpeak field | Value |
| --- | --- |
| 1 | Sitting time in seconds |
| 2 | Movement flag, 0 or 1 |
| 3 | Typing flag, 0 or 1 |
| 4 | Temperature in °C |
| 5 | Light in lux |
| 6 | Activity flag, 0 or 1 |

## Recorded live tests

These results come from the [46 readings](evidence/DeskPulse-LIVE-readings.csv) and [59 events](evidence/DeskPulse-LIVE-events.csv) exported on 22 December 2026. All times below are UTC. The original log includes earlier 60-second trials. The failure and recovery example below uses the 120-second setting in this flow.

| Test | Expected behaviour | Observed result |
| --- | --- | --- |
| High temperature | At 32 °C or above, log a hot-room warning. | Entry 117 measured 80 °C. The monitor logged `WARNING · Hot room` at 11:10:53. |
| Low temperature | At 18 °C or below, log a cold-room warning. | Entry 118 measured −3 °C. The monitor logged `WARNING · Cold room` at 11:12:13. |
| Return to normal | Clear the warning once all conditions are in range. | Entry 119 measured 26.4 °C. The log recorded `CLEARED` at 11:13:33. |
| Stale reading | Flag a failure at the first check when the last entry is at least 120 seconds old. | Entry 128 was timestamped 11:55:04. The monitor logged `FAILURE · STALE` at 11:57:10, about 126 seconds later. |
| Recovery | Log recovery when a fresh, valid reading arrives. | Entry 129 was timestamped 11:58:37. The monitor logged `RECOVERED` at 11:58:40, 90 seconds after detection. |

## Reproduce the interruption

1. Start Wokwi and confirm that **LIVE** shows a fresh reading. Leave Node-RED running with internet access.
2. Pause uploads by stopping the Wokwi simulation. Make sure no other device is updating the same channel.
3. Watch **Event log**. When the latest entry reaches 120 seconds of age, the next poll reports **FAILURE** with code **STALE**. The dashboard labels the retained values as the last valid readings.
4. Restart Wokwi and wait for a new upload. The first successful check records **RECOVERED**. The next healthy check returns to **ONLINE**. The event log retains the recovery even after the status changes.
5. Use **CSV** and **Export log** before restarting Node-RED to preserve the readings and events.

A stale entry shows that updates stopped. It does not identify what interrupted the uploads. The 90-second duration in the log measures time from detection to recovery, separate from the 120-second detection threshold.
