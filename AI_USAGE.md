## AI Tools being used
I subscribe to 3 AIs: Antigravity, Codex, and Claude. So I built tools to handle communication between those three. But in this simple project, I am just using Antigravity.

### Why Antigravity?
My wife and her office friends use Codex and Claude. Personally, I have already adjusted Antigravity's memory to follow my expected behavior.
I love to do `plan mode` because it aligns my thoughts with the AI. I already provided a rule for Antigravity to always show what it understands (`short plan mode`), and to always write its thinking process to make it easier for me to debug.

### Why Obsidian?
Obsidian is the best markdown editor I've ever known. We can just open the folder like we open a folder in VS Code.
The images for documentation can just be copy-pasted instead of remembering the path of the image.
Since it's markdown, AI can understand it more easily.
AI can also help me process the document, such as highlighting important information, summarizing, and researching.

## When Did AI Accelerate My Dev?
I subscribed to 3 AIs. I wanted to use them easily, so I built an AI agent wrapper and orchestrator.

### My Own Agent Orchestrator
I built `Agenttown` (inspired by Gathertown). There are `pixelagent` tools already, but they are only for `claude code`. The other purpose is because my wife is starting to love vibe coding and doesn't want to touch VS Code or the terminal.

Antigravity has a bad UX. Luckily, they provide the Antigravity CLI (`agy`) and SDK, so I could build tools to manage Antigravity in my expected way. I leverage each AI's CLI hooks and MCP to control the status and share context to avoid file edit conflicts.

Antigravity also does not allow me to paste PDFs. Using mine, it simply copies the uploaded files to a location and mentions the file location in the prompt.

![[image-my-local-ai-orchestrator.png]]

## When AI Needed Correction / Was Rejected
A bottleneck of AI is that it is not up to date. When first building the boilerplate, it used Next.js 14, while by August 2026 it has already reached Next.js 16. It caused some libraries not to work well. I needed to mention "research latest update" to make the agent use `web_search` tools to find the latest documentation. But sometimes it still could not understand it, so I had to use the classic way: reading the documentation and googling using some `"exact"`, `after:year`, and other search filter tricks to get proper documentation.

## What to change in future?
Boilerplate is a bottleneck, so in the future we need to build modular systems where we only need to change the `adapter`-level code. An `adapter` is glue which allows us to change libraries or connect between modules, such as CRM x ERP. Our mission becomes focusing on architecture from top to bottom.

## How to verify final code?
Before pushing to Git, I always review the code. That's why sometimes I am only able to make small changes to keep the commit messages specific and understandable. 
The other way is having a standard for building code. An example is code patterns. From my experience, it is easier for me to read the code when I am familiar with the pattern. My pattern uses functional folder names, for example: `lib`, `utils`, `components`, `routers`, `ai`, `docs`, etc.
To verify the result, we need to do manual testing since AI doesn't have eyes. It can take screenshots, but from my experience it takes a very long time because the image needs to be understood first. But AI is good at code, so I still use unit tests and E2E using Playwright (because it can take screenshots and I can trace the flow more easily).