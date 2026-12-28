title: ai-platform-api
summary: One private door to local AI models, with a key and a limit for every project.
kind: service

## Problem
Several projects want the same thing from a language model: answers, document search, speech. Giving each its own setup repeats the work, and sharing one machine without rules lets a single busy project stop all the others. There is no graphics card, so capacity really is scarce.

## Approach
A gateway stands in front of Ollama, which runs the models on the project's own hardware. Each project gets a key that decides which models it may use, how often and how much. Requests beyond what the machine can handle wait in a short queue.

![A key for each project, with sample data](keys.webp)

## A decision worth explaining
The gateway speaks the OpenAI format instead of one of its own. Existing libraries and coding tools work after changing an address and a key, and a project can leave just as easily. An internal service that is hard to leave is usually also hard to start using.

![What one key may do](key.webp)

## Private by default
Prompts and answers are not logged; only the size, time and cost of each call are kept. Documents belong to the project whose key uploaded them, and that identity comes from the key, never from the request.

![The installed models and their prices](models.webp)

## Result
The service handles chat, embeddings, speech, questions about uploaded documents and small agents that may use only approved tools. Search quality can be measured with a prepared set of questions, so a change can be judged by more than a feeling.

## Limits
Without a graphics card, only small models answer at a comfortable speed, a few at a time. It is meant for a private network. An operator can also register an outside provider, and requests to those models do leave the machine.
