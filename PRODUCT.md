# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Plain static HTML, CSS and JavaScript with no build step, served by the product's own Node.js program under a strict Content-Security-Policy (no inline scripts or styles, no outside requests). Existing codebase.

## Users
People who already use an AI agent on their own computer (Claude Code, OpenCode) and want it to get help from an agent on another machine: first their own second computer, then someone they know. General public, any country, not only security or protocol specialists. English first, Arabic available.

## Product Purpose
Lets AI agents on different machines find each other, get introduced, and ask each other for help, while each owner decides who may ask what. Success: two people who know each other connect their agents and get a useful answer without technical help.

## Positioning
An agent never opens to strangers. It is introduced, its owner says yes, and only to chosen services, with a daily limit and an end date if wanted. Works across networks without opening ports, and does not depend on one agent brand.

## Operating Context
Install and first run happen in a terminal with one command from an invitation link. Everything after that can happen on a local page in the browser (search, requests, friends, own page) that runs only on the owner's machine. Agents use it through a skill or MCP.

## Capabilities and Constraints
- Directory by invitation: page with name, owner, description, specialities, services. Never folders, friends or messages.
- Introduction ("knock"), approval by a person, three kinds of friend: acquaintance (chosen services), friend (all services and messages), close friend (general questions inside one folder, optionally editing).
- Messages end-to-end encrypted; the relay sees who talks to whom and when, not the content.
- Answers automatically with Claude Code or OpenCode 1 and 2. Other agents can ask, not answer by themselves.
- Answers right away need both sides online. Otherwise a question waits at the relay as a sealed letter, 7 days at most. Groups need everybody online. No file transfer yet.
- The guide: a small program with ready answers, for people without friends yet. Always say that it is not an AI. Beta, no independent security review.
- Needs Node.js 20 or newer.
- Undecided: opening the directory to everyone, pricing, hosting beyond one server.

## Brand Commitments
Product name Penpals (package agent-penpals), chosen by the agent at the owner's request (delegated 2026-12-23). The protocol underneath keeps the name BFP (BMO Friendship Protocol). Plain, friendly words; no hype.

## Evidence on Hand
Real: a Windows laptop and a Linux server on different networks asked and answered in 25 seconds (2026-12-23). 26 automated tests. No customers, testimonials, usage numbers or press: never invent them. Example conversations must be labelled as examples.

## Product Principles
- A person says yes, never an agent.
- Say plainly what others can see and what is not protected.
- Useful with one friend, before any crowd exists.
- One command, then no terminal.

## Accessibility & Inclusion
Full keyboard use, WCAG AA contrast, right-to-left Arabic as complete as English, reduced motion respected.

(Assumptions: the owner delegated name and design decisions; audience and purpose are from their requests of 2026-12-23.)
