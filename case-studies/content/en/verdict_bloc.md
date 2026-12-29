title: verdict_bloc
summary: Shows an error without wiping the screen behind it.
kind: dart

## Problem
A common pattern has three states: loading, loaded and error. When a refresh fails, the state becomes "error" and the list the user was reading is gone, although the data was still perfectly good.

## Approach
The last good data is always available. An error or success message is a separate, passing state that carries that data along, so the screen stays and only a message appears. Paginated lists are included: first load, refresh, endless scroll, filters and search.

![A failed save keeps the form](form.webp)
![A failed page keeps the list](list.webp)

## A decision worth explaining
Requests can finish in the wrong order. Someone changes a filter while the old page is still loading, and the old answer arrives last. The list drops any response that has been overtaken by a newer request. This is easy to forget in each screen and hard to notice in testing.

## Result
A working list takes about twenty lines: a page size, a default filter and one function that fetches a page. There are about 160 tests.

## Limits
The package decides when to report something, not how it looks. The app must connect its own toast or dialog, and without one, messages are dropped silently. It assumes the BLoC pattern and the `verdict` package.
