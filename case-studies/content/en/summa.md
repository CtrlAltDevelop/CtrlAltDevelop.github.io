title: Summa
summary: Personal accounting for Iran that reads the bank's text message and asks before it records.
kind: product

## Problem
In Iran the bank's text message is often the only record of a purchase. Installments, gold, foreign currency and cash live somewhere else, or nowhere. Typing everything in by hand lasts about a week.

## Approach
The user shares or pastes the message. A pattern written for that bank reads it first, and a small language model on the project's own server is asked only when no pattern fits. The result waits for the user to confirm it.

![Home, with net worth](home.webp)
![A new wallet](form.webp)
![Balances and actions](panels.webp)

## A decision worth explaining
The model is never trusted with money. Its answer must fit a fixed shape, and the amount must appear word for word in the original message, otherwise it is turned down. The assistant in the app can suggest an entry but cannot write one. The "Register" button sends the same request as the ordinary form, from the user's own phone.

## Balances that can be explained
A balance is never typed over. It is worked out from events, starting with the opening balance, so every figure can be traced. Amounts are stored as whole numbers in the smallest unit, and a transfer keeps the exchange rate the user entered on that day.

![The dashboard on a large screen](dashboard-wide.webp)

## Result
Expenses, loans, installments and assets appear together as one net worth, in Toman with its value in dollars and grams of gold. The app keeps a queue of changes, so it can be used without a connection and catch up later.

## Limits
It is for Iran and Persian only for now. The raw text is not stored by default, but it does travel to the server to be read. Asset prices are approximate and refreshed every few hours. The website is a preview with sample prices.
