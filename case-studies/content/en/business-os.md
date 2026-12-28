title: Business OS
summary: Runs the back office of a small shop, and answers questions about it in plain language.
kind: product

## Problem
A small cafe or shop keeps its orders, customers and money in different places. Answering "why did sales drop this week?" means opening all of them, and there is nobody on staff whose job that is.

## Approach
Customers, orders, invoices, stock and finance live in one Django backend, and one Flutter app shows them on the web, desktop and phone, in Persian and English. On top sits a chat. An orchestrator reads the question and hands it to the agent that knows the subject: sales, marketing, finance, content or reports.

![Orders of a sample cafe](orders.webp)
![Profit and loss, with sample figures](finance.webp)

## Working with customers
Each customer has a profile with their orders and past contact. The system marks valuable customers and those who are drifting away, so the owner knows who to call first. At the till, a phone number is enough to link a sale to its customer.

![The till asks for the customer's number first](till.webp)

## A decision worth explaining
Automation can ask before it acts. A rule may prepare a broadcast or a discount, but approval workflows let the owner accept or reject it, and an audit log keeps what happened. A shop owner will not trust a system that messages customers on its own.

![Automation, with rules, approvals and a log](automation.webp)

## Result
The team asks about orders, reviews customer activity and reads sales reports in one place. Slow work, such as reports and imports, runs in Celery, and n8n workflows connect outside services.

## Limits
Stock and notifications are still being extended. The assistant uses a language model, so important figures are worth checking against the reports. The pictures come from a local run with sample data.
