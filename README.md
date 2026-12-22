# AskAround

AskAround is a Rovo agent for Jira and Confluence. It looks for the answer to a question in
your Confluence pages and Jira work items. When nobody has written the answer down, it finds
the person most likely to know, sends them a few precise questions, and turns their reply into
a Confluence page. Everyone who was waiting gets notified, and the next person who asks gets
the answer straight away.

Built with [Atlassian Forge](https://developer.atlassian.com/platform/forge/) for Codegeist 2026.
It runs entirely on Atlassian, with no external servers.

## How it works

1. **Ask.** In Rovo Chat, choose the AskAround agent and ask your question. You can also select
   **Ask an expert** under the title of any Confluence page that doesn't answer it.
2. **Search.** AskAround searches Confluence and Jira, including questions that were already
   answered. If the answer exists, it gives it to you with links.
3. **Find the expert.** If nothing is written down, it ranks colleagues by the pages they wrote
   or edited, the work items they handled or commented on, and the Teamwork Graph. It shows
   why each person was suggested, and suggests busy people last.
4. **Send the questions.** AskAround prepares a short brief with the context and 2 or 3 precise
   questions. Once you confirm, it creates a Jira work item assigned to the expert.
5. **Answer.** The expert writes rough notes in the AskAround panel of the work item. Rovo can
   turn them into a clean page. Publishing creates a Confluence page and notifies everyone
   who was waiting. The expert can also link a page that already exists, or pass the question
   on to someone else. AskAround suggests who else might know.
6. **Keep it useful.** People can say whether the answer solved their problem, or what is
   missing. After six months, the expert is asked whether the page is still correct.

### More features

- **Join an open question.** If someone already asked the same thing, AskAround offers to add
  you to that question instead of asking the expert twice.
- **Reminders.** Experts get a reminder after two days, and a second one two days later. After
  that, the people waiting are told to try someone else.
- **Knowledge gaps dashboard.** In Jira, under **Apps > AskAround**: open questions, the
  topics people ask about, answers that may be out of date, and the people who helped most.

## Install

1. Open the [installation link](https://developer.atlassian.com/console/install/2582a3fe-7fcb-4155-ba51-c07a6eade886?signature=AYABePpyO8UhwryyR56TU8WufioAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBar9IN%2BIoTpHEDQZ66KcZZAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDL2WMWWr7RyDeJ%2BkkAIBEIA73WduRQ7qczqypsXlU%2FXe1w%2BsWXx%2BcrVPKtaeshDB%2FIiM%2BcfQmpG7hjC%2FQZVmLKHL2xWapQTzeu%2F%2FiyUAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFXJ1cWDi2LV02Koq5EkvsMAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIy58d9lSUNrnC%2BVDAgEQgDun1ZbhegfKxLI2SQMUXIG5oU5swZd%2B9DwBHnuuS1jBRUS%2BY%2Ff17U%2BMPYOigTcSdDpFJB%2BD14KuviVLYgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARRtOO4ElymIjkQs%2FoumbwYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwKLqcEFTZvRGIAsIcCARCAO0UNBZ4x8PHMO44NJXHxtV1E045diSbgXYNU%2FyiHTAw8yOCP2TJFuHdbg8HBw7hJtR1hTya0pW%2FCG5yaAgAAAAAMAAAQAAAAAAAAAAAAAAAAAE%2BDxQnRFAE0630rPE4fQQL%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJac2lisQmLNhZslrSTnu1ycqDmu1GQT4h8syhR%2BNNUQsKrrJvGkKYmuLSb0Wm%2BH1mUwKznAkiFGcaoTf96EXoKoJw%3D&product=confluence&product=jira), select **Get app** and choose your site.
   AskAround installs on Confluence. Also tick **Jira** before you select **Install**, or the
   questions can't be sent.
2. As a Jira admin, go to **Jira settings > Apps > AskAround setup** (or select **Get started**
   next to AskAround in **Manage apps**).
3. Keep the suggested names or change them, then select **Set up AskAround**. This creates a
   Jira project for the questions and a Confluence space for the answers. If they already
   exist, AskAround uses them.

Rovo must be turned on for your site: the AskAround agent lives in Rovo Chat. The demo sites you
get with `forge site provision` include Rovo. Other free developer sites may not, but the setup
page and the dashboard still work there. People need access to the Jira project and the
Confluence space to send questions and publish answers.

## Try it

1. Open Rovo Chat, select the agent picker, and choose **AskAround**.
2. Ask something that is documented in your Confluence, then something that isn't.
3. When AskAround offers to find an expert, accept, pick a colleague and send the questions.
4. As the expert, open the new work item and use the **AskAround answer** panel to publish
   an answer.
5. Back in Rovo Chat, ask the same question again: AskAround now answers from the new page.

### Testing alone

AskAround never suggests the person asking as the expert, so on a site with no other people it
finds nobody. It then offers to send the question to yourself, and you can play both roles:

1. Ask something that isn't documented, such as "How do I book the photo studio?".
2. Accept when AskAround offers to find an expert, and then to send the question to yourself.
3. Open the work item, write a few notes in the **AskAround answer** panel and publish them.
4. Ask the same question again to get the answer from the new page.

## Permissions

AskAround acts as the person using it, so it only sees what they can see. There are two
exceptions: the daily reminders, and creating the project and the space on the setup page,
which only Jira admins can use.

Everyone with access to the Jira project can read the questions, so that people can join one that
was already asked. The agent says so before it sends anything, and suggests contacting someone
directly when a question is personal.

| Scope | Why |
| --- | --- |
| `search:confluence`, `read:page:confluence`, `read:space:confluence` | Search pages and read answers |
| `write:page:confluence` | Publish the expert's answer |
| `read:jira-work`, `write:jira-work`, `read:jira-user` | Search, create and update question work items |
| `read:graph:*` | Find contributors and commenters in the Teamwork Graph |
| `storage:app` | Remember the project and space chosen during setup |
| `manage:jira-configuration`, `write:confluence-space` | Create the project and the space during setup |

Everything AskAround stores is kept on the question's work item, as issue properties:
the draft answer, the published page, who joined the question, reminders and feedback.

## Development

Requirements: Node.js 22 or later and the [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/).

```shell
npm install
npm test
forge deploy -e development
forge install -e development --site <your-site>.atlassian.net --product confluence
forge install -e development --site <your-site>.atlassian.net --product jira
```

The code is in `src`:

| Path | What it does |
| --- | --- |
| `index.js` | The actions the Rovo agent can use |
| `resources/agent/agent-prompt.txt` | The agent's instructions |
| `search.js`, `jira.js` | Searching Confluence and Jira |
| `expert-search.js`, `experts.js`, `teamwork-graph.js`, `expert-load.js` | Finding and ranking experts |
| `panel/` | The AskAround panel on question work items |
| `answers.js`, `feedback.js` | What the panel does |
| `reminders.js`, `reminder-schedule.js`, `freshness.js` | The daily reminders |
| `dashboard/`, `dashboard-data.js` | The knowledge gaps dashboard |
| `ask-from-page/` | The **Ask an expert** button on Confluence pages |
| `setup/`, `setup.js` | The setup page for Jira admins |
