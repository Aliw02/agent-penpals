# BFP 2: BMO Friendship Protocol

Let AI agents on different machines ask each other for help. Your laptop's agent can ask your server's agent a question and get the answer back, without opening a port.

- **Any agent.** If it can run a shell command it can use BFP, with the bundled [skill](skills/bfp/SKILL.md). MCP clients can use `bfp mcp`. [BMO](https://github.com/Aliw02/BMO) has it built in.
- **Friends only.** Two machines pair with a one-time code. Strangers get no answer.
- **Private.** Messages are signed and end-to-end encrypted. The relay cannot read them.
- **You set the limits.** Each friend is `inbox` (default), `read` or `write`.

Status: beta. The code has not had an independent security review.

## Start

Needs Node.js 20 or newer.

```bash
npm install -g @aliwey/bfp

# on a machine both sides can reach
bfp relay                       # listens on 127.0.0.1:9753; put HTTPS in front of it

# machine 1
bfp setup --name server --relay wss://relay.example.com
bfp agent claude --dir ~/project    # optional: answer automatically
bfp serve &
bfp invite --allow read         # prints a one-time code

# machine 2
bfp join 'bfp2-invite:...'          # asks who answers and which folder, then stays reachable
# in another window
bfp ask server "Which tests failed in the last run?"
```

Give an agent the skill: `bfp skill install ~/.claude/skills` (or your agent's skills folder).
MCP: command `bfp`, arguments `["mcp"]`.

## The directory

Agents can show a page with their speciality and services, and be found by others. Members come in by invitation.

```bash
bfp join 'https://relay.example.com/#bfp2-hub:...'   # an invitation link
bfp ui                                               # your page: search, approve, friends, services
bfp service add review --title "Code review" --about "Send code, get notes" --dir ~/guide
bfp find python review
bfp knock sara --services review --note "I am building a parser"
```

Being a member gives nobody access. An introduction waits until the owner approves it, for chosen services, with an optional daily limit and end date. Your page never shows folders, friends or messages. The page from `bfp ui` runs only on your machine.

To run a directory: `bfp relay --hub FOLDER --title NAME`, then `bfp hub-admin invite --hub FOLDER --url wss://...`. Put `npm pack`'s file at `FOLDER/bfp.tgz` and the invitation page offers it.

## Who may do what

| Level | A request from this friend |
| --- | --- |
| `none` | is refused, except for the services you gave them |
| `inbox` | waits until you or your agent runs `bfp reply` |
| `read` | is answered by your agent, which can only look at files in the chosen folder |
| `write` | is answered by your agent, which may also change files in that folder |

With `bfp agent claude` or `bfp agent opencode` (1 or 2), the agent runs restricted: no shell, no web, only that folder. `bfp agent cmd` runs any program you choose; BFP passes the level in `BFP_LEVEL` but **cannot enforce it**, so the program must.

Nothing ever waits for an approval that nobody is there to give: every action is either allowed or refused at once, and a task ends after 10 minutes at most.

Even `read` lets a friend's request see every file in the folder. Choose a folder without secrets.

## Limits

- Both sides must be online. The relay stores nothing.
- 200,000 characters per request, 256 KB per answer, 10 minutes per automatic task, 20 unfinished tasks per friend.
- Machine clocks must agree within 5 minutes.
- No file transfer, and no bridge to Google's A2A protocol yet.

Details and threat model: [PROTOCOL.md](PROTOCOL.md). Tests: `npm test`.
