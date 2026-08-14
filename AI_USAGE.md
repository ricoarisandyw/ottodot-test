## AI Tools being used
I subscribe on 3 AI. Antigravity, Codex, and Claude. so I built tools to handle communication between those three. But in this simple project, I just using antigravity.
### Why Antigravity?
My wife and her office friends using codex and claude. Me personally already adjust Antigravity memory to follow my expected behavior.
I love to do `plan mode` because it aligning my thought with AI. I already provide rule for Antigravity to always show what it understanding `short plan mode`, and always writing it thinking process to make me easier to debug.

### Why Obsidian?
Obsidian is the best markdown editor I've ever known. We can just open the folder like we open folder for VS Code.
The image for documentation can be just copy paste instead of remembering the path of the image.
Since it's markdown, AI can understand it easier.
AI can help me to processing the document also like highlighting important information, summarizing, researching.

## When AI Accelerate My Dev?
I subscribed to 3 AI. I want to use it easily then I built AI Agent wrapper and orchestrator.

### My Own Agent Orchestrator
 I build `Agenttown` (inspired by Gathertown). There's `pixelagent` tools already but it's only for `claude code`. The other purpose is because my wife starting to love vibe coding and don't want to touch VSCode or Terminal.

Antigravity has a bad UX. Luckily they provide antigravity cli (agy) and SDK so I can built tools to manage antigravity in my expected way. I leverage each of AI cli hooks and MCP to control the status, context sharing to avoid file edit conflict.

Antigravity also not allow me to paste pdf. using mine, it's simply just copy the uploaded files to some place and mentioned file location in prompt.

![[image-my-local-ai-orchestrator.png]]

## When AI Need Correction / Rejected
Bottleneck of AI is not updated. When first time building boilerplate, it using Next.js 14 while August 2026 already reach Next.js 16. it made some library didn't work well. I need to mention "research latest update" to make Agent using web_search tools to find latest documentation. But sometimes they still cannot understand it so I need to use classic way with reading the documentation and googling using some `"exact"`, `after:year`, and some filter tricks to get proper documentation.

## What to change in future?
Boilerplate is bottleneck, so in future we need to build Modular which just need to change the `adapter` level code. `Adapter` is a glue which allow us changing library or connecting between module such as CRM x ERP. Our mission becoming focus on architecture from top to bottom.

## How to verify final code?
Before push to git, I always review the code. That's why sometimes I only able to create little change to keep the commit message specific and understandable. 
The other way is having standard on building code. For example is code pattern. From my experience, I will easier to read the code when I familiar with the pattern. My pattern is functional folder name. example : lib, utils, components, routers, ai, docs, etc.
To verify the result, we need to do manual test since AI don't have an eyes. It can do Screenshoot but from my experience it will take super long since the image need to be undestanding first. But AI is good at code so I still using unit test and e2e using playwright (because it can do screenshot and I can trace the flow easier).