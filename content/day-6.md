# Pythonic code, testing and quick-fire questions

Two things separate a "can code" candidate from a "writes good Python" candidate: **idioms** (comprehensions, generators, context managers, clean exceptions) and **testing**. Interviewers also love quick-fire concept questions between coding tasks: GIL, generators, mutability, `with`. Today covers all three.

## Overview

| Topic | Know this | Typical question |
|---|---|---|
| Comprehensions | list / dict / set / generator forms | "Rewrite this loop more Pythonically" |
| Built-ins | `enumerate`, `zip`, `any`, `all`, `sorted(key=)`, unpacking | Shows fluency instantly |
| `*args` / `**kwargs` | Collect and forward arguments | "How does this decorator accept any function?" |
| Generators | `yield`, lazy evaluation, memory | "Process a 50 GB log file" |
| Context managers | `with`, `@contextmanager`, cleanup on error | "How do you make sure the file/lock is released?" |
| Exceptions | Specific `except`, custom errors, `raise ... from`, `finally` | "How would you handle errors here?" |
| Concurrency basics | GIL, threads vs processes vs asyncio | "Is Python multi-threaded?" |
| pytest | `assert`, `pytest.raises`, `parametrize`, fixtures | "How would you test this?" |

**Skip for now:** metaclasses, descriptors, `__slots__`, C extensions, deep asyncio internals.

## Pythonic idioms

### Comprehensions

One line that builds a collection from an iterable. Use them for simple map/filter logic, and switch to a loop when it stops being readable.

```python
tasks = [("T1", 5, "done"), ("T2", 9, "pending"), ("T3", 2, "pending")]

pending_ids = [tid for tid, _, status in tasks if status == "pending"]
priority_by_id = {tid: prio for tid, prio, _ in tasks}
statuses = {status for _, _, status in tasks}
total = sum(prio for _, prio, _ in tasks)          # generator expression: no list built

print(pending_ids, priority_by_id, statuses, total, sep="\n")
```

### Built-ins that replace loops

| Instead of | Write |
|---|---|
| `for i in range(len(xs)): x = xs[i]` | `for i, x in enumerate(xs):` |
| Indexing two lists in parallel | `for a, b in zip(xs, ys):` |
| A loop with a `found = True` flag | `any(...)` / `all(...)` |
| Manual min/max tracking | `min(xs, key=...)`, `max(..., default=None)` |
| Multi-level sorting by hand | `sorted(xs, key=lambda t: (-t.priority, t.id))` |
| `first = xs[0]; rest = xs[1:]` | `first, *rest = xs` |
| `d[x] = d.get(x, 0) + 1` in a loop | `Counter(xs)`, then `.most_common(k)` |

```python
robots = [("R1", 80, (0, 0)), ("R2", 15, (5, 5)), ("R3", 80, (1, 1))]

for i, (rid, battery, _) in enumerate(robots, start=1):
    print(i, rid, battery)

print(any(b < 20 for _, b, _ in robots))          # is any battery low?
print(all(b > 10 for _, b, _ in robots))          # are all above 10?

# highest battery first, then by id
print([r[0] for r in sorted(robots, key=lambda r: (-r[1], r[0]))])

first, *rest = robots
print(first[0], len(rest))

names, positions = ["R1", "R2"], [(0, 0), (5, 5)]
print(dict(zip(names, positions)))

from collections import Counter
print(Counter(["A", "B", "A"]).most_common(1))   # [('A', 2)]
```

### *args and **kwargs

`*args` collects extra positional arguments into a tuple, and `**kwargs` collects keyword arguments into a dict. Used at a call site, `*` and `**` **unpack** them. This is how decorators forward any signature.

```python
def log(message, *args, level="INFO", **kwargs):
    print(level, message, args, kwargs)

log("moved", "R1", 3.5, level="DEBUG", zone="north")

def move(robot_id, x, y):
    return f"{robot_id} -> ({x}, {y})"

point = (3, 4)
options = {"robot_id": "R9"}
print(move(**options, x=point[0], y=point[1]))
print(move("R1", *point))
```

## Iterators and generators

### Generators and yield

A function with `yield` returns a **generator**, which produces values one at a time, on demand. It keeps only one item in memory, so it can process huge files or infinite streams. A generator can be consumed **only once**.

```python
def read_events(lines):
    for line in lines:
        line = line.strip()
        if line and not line.startswith("#"):
            yield line.split(",")

log = ["# header", "R1,move", "", "R2,pick", "R1,drop"]
events = read_events(log)          # nothing has run yet
print(next(events))                # ['R1', 'move']
print(list(events))                # the rest
print(list(events))                # [], already exhausted

import itertools
squares = (n * n for n in itertools.count())      # infinite, but lazy
print(list(itertools.islice(squares, 5)))
```

**Iterator protocol in one line:** `for` calls `iter(obj)` and then `next()` until `StopIteration`. A generator implements both for you.

## Resources and errors

### Context managers

`with` guarantees cleanup (closing files, releasing locks, restoring state) **even if an exception is raised**. Write your own with `@contextlib.contextmanager`: code before `yield` is setup, and code in `finally` is cleanup.

```python
from contextlib import contextmanager
import time

@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {time.perf_counter() - start:.4f}s")

with timer("route planning"):
    sum(i * i for i in range(200_000))

try:
    with timer("failing job"):
        raise RuntimeError("motor stalled")
except RuntimeError as e:
    print("caught:", e)            # the timer still printed
```

The class version implements `__enter__` and `__exit__(self, exc_type, exc, tb)`. Returning `True` from `__exit__` suppresses the exception, which you rarely want.

### Exceptions done well

- Catch **specific** exceptions, as close to the cause as makes sense.
- Raise **custom exceptions** for domain errors, so callers can catch them precisely.
- Use `raise NewError(...) from err` to keep the original cause.
- `else` runs if no exception was raised; `finally` always runs.
- Python style is EAFP ("easier to ask forgiveness than permission"): `try: d[key]` rather than checking first, when failure is rare.

```python
class RobotError(Exception):
    """Base class for robot-domain errors."""

class LowBatteryError(RobotError):
    pass

def load_config(raw):
    try:
        battery = int(raw["battery"])
    except (KeyError, ValueError) as err:
        raise RobotError(f"invalid config: {raw!r}") from err
    else:
        if battery < 20:
            raise LowBatteryError(f"battery at {battery}%")
        return battery
    finally:
        print("config checked")

for raw in [{"battery": "85"}, {"battery": "5"}, {}]:
    try:
        print("ok:", load_config(raw))
    except LowBatteryError as e:
        print("low:", e)
    except RobotError as e:
        print("error:", e, "| caused by", repr(e.__cause__))
```

## Language quick-fire

### Concurrency: GIL, threads, processes, asyncio

CPython's **GIL** (Global Interpreter Lock) lets only one thread execute Python bytecode at a time. So:

| Workload | Use | Why |
|---|---|---|
| I/O-bound (HTTP, DB, files) | `threading` / `concurrent.futures.ThreadPoolExecutor` | Threads release the GIL while waiting on I/O |
| I/O-bound, very many connections | `asyncio` | One thread, cooperative `await`, thousands of tasks |
| CPU-bound (number crunching) | `multiprocessing` / `ProcessPoolExecutor` | Separate processes, separate GILs |
| Shared mutable state across threads | `threading.Lock`, `queue.Queue` | Avoid race conditions |

Python 3.13 adds an experimental free-threaded build without the GIL. It's worth mentioning, but the table above is still the expected answer.

### Mutability, copies and identity

| Concept | One-liner |
|---|---|
| Mutable | `list`, `dict`, `set`, most objects. Changing them in place is visible through every reference |
| Immutable | `int`, `float`, `str`, `tuple`, `frozenset`. "Changing" them creates a new object |
| Assignment | `b = a` copies the **reference**, not the data |
| Shallow copy | `a.copy()`, `list(a)`, `a[:]`: a new outer container that shares the nested objects |
| Deep copy | `copy.deepcopy(a)`: fully independent |
| `==` vs `is` | Value equality vs same object; use `is` only for `None`/`True`/`False`/enums |
| Argument passing | "Pass by object reference": functions can mutate arguments but can't rebind the caller's variable |

```python
import copy

route = [[0, 0], [1, 1]]
shallow, deep = route.copy(), copy.deepcopy(route)
route[0][0] = 99
print(shallow[0], deep[0])     # [99, 0] [0, 0]

def reset(items):
    items.append("mutated")    # visible to the caller
    items = []                 # rebinding: invisible to the caller

data = ["a"]
reset(data)
print(data)                    # ['a', 'mutated']
```

## Testing with pytest

### pytest essentials

pytest finds files named `test_*.py` and functions named `test_*`, and uses plain `assert`. Four features cover nearly every interview:

```python norun
# test_task_queue.py
import pytest
from task_queue import TaskQueue

@pytest.fixture
def queue():                                   # fresh object for every test
    q = TaskQueue()
    q.push("low", 1)
    q.push("high", 9)
    return q

def test_pops_highest_priority(queue):         # fixture injected by name
    assert queue.pop() == "high"

def test_empty_pop_raises():
    with pytest.raises(IndexError):
        TaskQueue().pop()

@pytest.mark.parametrize("nums, target, expected", [
    ([2, 7, 11], 9, (0, 1)),
    ([3, 3], 6, (0, 1)),
    ([1, 2], 99, None),
])
def test_two_sum(nums, target, expected):
    assert two_sum(nums, target) == expected
```

Run with `pytest -q`; use `pytest -k name` to run a subset and `pytest -x` to stop at the first failure. Use `unittest.mock` (or a hand-written fake, see dependency injection on Day 3) to replace slow or external dependencies.

**What to test, in order:** the happy path, edge cases (empty, one item, ties, duplicates), invalid input (it raises the right error), and a regression test for every bug you fix.

```python
# The same idea without pytest, so you can run it here
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return seen[target - n], i
        seen[n] = i

cases = [([2, 7, 11], 9, (0, 1)), ([3, 3], 6, (0, 1)), ([1, 2], 99, None)]
for nums, target, expected in cases:
    assert two_sum(nums, target) == expected, (nums, target)
print("all", len(cases), "cases pass")
```

## Quick-fire answers

Read these out loud until each answer takes under 20 seconds.

<details><summary>List vs tuple?</summary>

Lists are mutable; tuples are immutable, hashable (if their contents are) and slightly lighter. Use tuples for fixed records and dict keys.
</details>

<details><summary>How is a dict implemented? Why is lookup O(1)?</summary>

A hash table: the key's hash picks a slot, so lookups don't scan. Keys must be hashable. Since Python 3.7, dicts preserve insertion order.
</details>

<details><summary>Generator vs list?</summary>

A list stores every item in memory; a generator computes items lazily, one at a time, and can be consumed only once. Use generators for large or infinite streams.
</details>

<details><summary>What is a decorator?</summary>

A function that takes a function and returns a new one wrapping it. `@d` above `def f` means `f = d(f)`. Use `functools.wraps` to keep metadata.
</details>

<details><summary>What does `if __name__ == "__main__":` do?</summary>

The block runs only when the file is executed directly, not when it's imported as a module.
</details>

<details><summary>What is the GIL?</summary>

A lock in CPython that lets one thread run Python bytecode at a time. Threads still help for I/O-bound work; use processes for CPU-bound work.
</details>

<details><summary>`@staticmethod` vs `@classmethod`?</summary>

A classmethod receives `cls` and is used for alternative constructors; a staticmethod receives nothing special and is a namespaced helper.
</details>

<details><summary>Shallow vs deep copy?</summary>

A shallow copy duplicates the outer container but shares nested objects; `copy.deepcopy` duplicates everything recursively.
</details>

<details><summary>What are `*args` and `**kwargs`?</summary>

They collect extra positional arguments into a tuple and keyword arguments into a dict. At a call site, `*`/`**` unpack sequences/dicts into arguments.
</details>

<details><summary>How does Python manage memory?</summary>

Reference counting frees most objects immediately; a cyclic garbage collector cleans up reference cycles.
</details>

<details><summary>What's a context manager for?</summary>

Guaranteed setup and cleanup around a block (`__enter__`/`__exit__`), even when an exception is raised: files, locks, transactions, temporary state.
</details>

<details><summary>EAFP vs LBYL?</summary>

"Easier to ask forgiveness than permission" (`try/except`) vs "look before you leap" (`if` checks first). Python favours EAFP, especially where races are possible.
</details>

## Exercises

```quiz
? You need to process a 50 GB log file line by line. Best approach?
- `f.readlines()` into a list, then loop
* Iterate over the file object (or a generator) so only one line is in memory at a time
- Load it into a dict first
- Use `multiprocessing` to read it into RAM faster
> File objects are lazy iterators. Generators keep memory flat.

? What does this print?
~~~
gen = (n * 2 for n in range(3))
print(sum(gen), sum(gen))
~~~
- `6 6`
* `6 0`
- `0 6`
- `TypeError`
> A generator can only be consumed once. The second `sum` sees no items.

? Which workload benefits most from `multiprocessing` rather than threads in CPython?
- Downloading 100 web pages
- Waiting on database queries
* CPU-heavy number crunching
- Reading many small files
> CPU-bound work is limited by the GIL when using threads. Separate processes each get their own interpreter.

? Inside a `@contextmanager` function, where does cleanup go so it runs even when the `with` block raises?
- Before `yield`
- After `yield`, with no `try`
* In a `finally` around the `yield`
- In `__init__`
> Without `try/finally`, an exception in the `with` block skips the code after `yield`.

? What does `raise ConfigError("bad file") from err` add?
- It suppresses `err`
* It chains the original exception as `__cause__`, so the root cause stays in the traceback
- It retries the operation
- It converts the exception to a warning
> Use it when translating low-level errors into domain errors.

? In `def f(*args, **kwargs)`, what types are `args` and `kwargs`?
- list and dict
* tuple and dict
- tuple and list
- dict and dict
> Positional extras arrive as a tuple; keyword extras as a dict.

? Since Python 3.7, iterating over a plain `dict` yields keys in...
- Random order
- Sorted order
* Insertion order
- Hash order
> Insertion order is a language guarantee from 3.7.

? Best pytest tool to run the same test with ten input/expected pairs?
- A `for` loop inside one test
- Ten copy-pasted tests
* `@pytest.mark.parametrize`
- A fixture
> Each case is reported separately, and adding a case is one line.

? What does `first, *rest = [1, 2, 3, 4]` give?
* `first = 1`, `rest = [2, 3, 4]`
- `first = 1`, `rest = (2, 3, 4)`
- `first = [1]`, `rest = [2, 3, 4]`
- `SyntaxError`
> Starred assignment always collects into a **list**.

? Which line counts how often each word appears in `words`?
- `set(words)`
- `dict(words)`
* `Counter(words)`
- `sorted(words)`
> `Counter` builds `{word: count}` in one pass.

? What does `Counter(["a", "b", "a"]).most_common(1)` return?
- `'a'`
- `('a', 2)`
* `[('a', 2)]`
- `{'a': 2}`
> It always returns a **list** of `(item, count)` tuples. Use `most_common(1)[0]` to unpack.
```

```exercise
title: Top-k frequent words
kind: build
time: 8 min
@@ prompt
Return the `k` most frequent words, most frequent first. When counts tie, the word that **appeared first** in the input comes first. `Counter.most_common` already behaves this way.
@@ starter
from collections import Counter


def top_k(words, k):
    pass


print(top_k(["pick", "drop", "pick", "move", "drop", "pick"], 2))   # ['pick', 'drop']
@@ tests
def test_basic():
    assert top_k(["pick", "drop", "pick", "move", "drop", "pick"], 2) == ["pick", "drop"]

def test_ties_keep_first_seen_order():
    assert top_k(["b", "a", "c", "a", "b"], 2) == ["b", "a"]

def test_k_larger_than_unique_words():
    assert top_k(["x", "y", "x"], 5) == ["x", "y"]

def test_returns_words_not_tuples():
    result = top_k(["a"], 1)
    assert result == ["a"], f"expected ['a'], got {result!r}"
@@ solution
from collections import Counter


def top_k(words, k):
    return [word for word, _ in Counter(words).most_common(k)]


print(top_k(["pick", "drop", "pick", "move", "drop", "pick"], 2))
@@ hint
`most_common(k)` returns `[(word, count), ...]`. Unpack it with a list comprehension.
```

```exercise
title: Merge overlapping intervals
kind: build
time: 12 min
@@ prompt
Robots reserve a charging dock for time windows `(start, end)`. Merge overlapping **or touching** windows and return them sorted by start, as a list of tuples. The input may be unsorted, and you must not modify it.

`[(1, 3), (8, 10), (2, 6), (6, 7)]` → `[(1, 7), (8, 10)]`

A very common interview question: sort, then make one pass.
@@ starter
def merge_intervals(intervals):
    pass


print(merge_intervals([(1, 3), (8, 10), (2, 6), (6, 7)]))   # [(1, 7), (8, 10)]
@@ tests
def test_example():
    assert merge_intervals([(1, 3), (8, 10), (2, 6), (6, 7)]) == [(1, 7), (8, 10)]

def test_touching_windows_merge():
    assert merge_intervals([(1, 2), (2, 3)]) == [(1, 3)]

def test_contained_window():
    assert merge_intervals([(1, 10), (2, 3)]) == [(1, 10)]

def test_no_overlap_stays_sorted():
    assert merge_intervals([(5, 6), (1, 2)]) == [(1, 2), (5, 6)]

def test_empty():
    assert merge_intervals([]) == []

def test_input_is_not_modified():
    data = [(3, 4), (1, 2)]
    merge_intervals(data)
    assert data == [(3, 4), (1, 2)]
@@ solution
def merge_intervals(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged


print(merge_intervals([(1, 3), (8, 10), (2, 6), (6, 7)]))
@@ hint
`sorted()` returns a new list (so the input is untouched). Then, for each window: if it starts before (or exactly when) the last merged window ends, extend that window's end with `max`; otherwise append it.
```

```exercise
title: LRU cache
kind: build
time: 15 min
@@ prompt
Implement `LRUCache(capacity)`:

- `get(key)`: return the value, or `None` if missing. A successful `get` makes the key **most recently used**.
- `put(key, value)`: insert or update (updating also makes it most recent). If the cache is over capacity, evict the **least recently used** key.
- `len(cache)`: the number of stored keys.

Both operations should be O(1). Hint: `collections.OrderedDict`.
@@ starter
from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        pass

    def get(self, key):
        pass

    def put(self, key, value):
        pass


cache = LRUCache(2)
cache.put("a", 1)
cache.put("b", 2)
cache.get("a")
cache.put("c", 3)          # evicts "b"
print(cache.get("b"), cache.get("a"), cache.get("c"))   # None 1 3
@@ tests
def test_get_and_put():
    c = LRUCache(2)
    c.put("a", 1)
    assert c.get("a") == 1 and c.get("zzz") is None

def test_evicts_least_recently_used():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    c.put("c", 3)
    assert c.get("a") is None and c.get("b") == 2 and c.get("c") == 3

def test_get_refreshes_recency():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    c.get("a")
    c.put("c", 3)
    assert c.get("b") is None and c.get("a") == 1

def test_put_updates_value_and_recency():
    c = LRUCache(2)
    c.put("a", 1)
    c.put("b", 2)
    c.put("a", 10)
    c.put("c", 3)
    assert c.get("a") == 10 and c.get("b") is None

def test_len_never_exceeds_capacity():
    c = LRUCache(3)
    for i in range(10):
        c.put(i, i)
    assert len(c) == 3

def test_caches_are_independent():
    a, b = LRUCache(1), LRUCache(1)
    a.put("x", 1)
    assert b.get("x") is None
@@ solution
from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self._data = OrderedDict()

    def get(self, key):
        if key not in self._data:
            return None
        self._data.move_to_end(key)
        return self._data[key]

    def put(self, key, value):
        self._data[key] = value
        self._data.move_to_end(key)
        if len(self._data) > self.capacity:
            self._data.popitem(last=False)

    def __len__(self):
        return len(self._data)


cache = LRUCache(2)
cache.put("a", 1)
cache.put("b", 2)
cache.get("a")
cache.put("c", 3)
print(cache.get("b"), cache.get("a"), cache.get("c"))
@@ hint
`OrderedDict.move_to_end(key)` marks a key as most recent; `popitem(last=False)` removes the oldest. Don't forget `__len__`.
```

```exercise
title: Lazy chunking generator
kind: build
time: 10 min
@@ prompt
Write a generator `chunked(iterable, size)` that yields lists of up to `size` items, so the last chunk may be shorter. It must be **lazy** and work on infinite iterators. Raise `ValueError` if `size < 1`.

`list(chunked(range(7), 3))` → `[[0, 1, 2], [3, 4, 5], [6]]`
@@ starter
import itertools


def chunked(iterable, size):
    pass


print(list(chunked(range(7), 3)))
@@ tests
import itertools
import inspect

def test_example():
    assert list(chunked(range(7), 3)) == [[0, 1, 2], [3, 4, 5], [6]]

def test_exact_multiple():
    assert list(chunked("abcd", 2)) == [["a", "b"], ["c", "d"]]

def test_empty():
    assert list(chunked([], 3)) == []

def test_is_a_generator():
    assert inspect.isgenerator(chunked([1, 2], 1))

def test_works_on_infinite_input():
    gen = chunked(itertools.count(), 2)
    assert next(gen) == [0, 1] and next(gen) == [2, 3]

def test_rejects_bad_size():
    with raises(ValueError):
        list(chunked([1, 2], 0))
@@ solution
import itertools


def chunked(iterable, size):
    if size < 1:
        raise ValueError("size must be at least 1")
    it = iter(iterable)
    while chunk := list(itertools.islice(it, size)):
        yield chunk


print(list(chunked(range(7), 3)))
@@ hint
Turn the input into an iterator with `iter()`, then repeatedly take `list(itertools.islice(it, size))` until it comes back empty.
```

```exercise
title: Temporary status context manager
kind: build
time: 10 min
@@ prompt
Write `temporary_status(robot, status)` with `@contextmanager`. Inside the `with` block, `robot.status` is `status`; afterwards it's restored to its **previous** value, **even if the block raises**. The exception must still propagate. The `with ... as r` target should be the robot.
@@ starter
from contextlib import contextmanager


class Robot:
    def __init__(self):
        self.status = "idle"


def temporary_status(robot, status):
    pass


r = Robot()
with temporary_status(r, "maintenance") as same:
    print(same.status)     # maintenance
print(r.status)            # idle
@@ tests
class Bot:
    def __init__(self, status="idle"):
        self.status = status

def test_sets_status_inside_block():
    b = Bot()
    with temporary_status(b, "charging") as same:
        assert b.status == "charging" and same is b

def test_restores_previous_status():
    b = Bot("working")
    with temporary_status(b, "charging"):
        pass
    assert b.status == "working"

def test_restores_even_when_block_raises():
    b = Bot()
    with raises(RuntimeError):
        with temporary_status(b, "maintenance"):
            raise RuntimeError("arm jammed")
    assert b.status == "idle"

def test_nested_blocks_restore_in_order():
    b = Bot()
    with temporary_status(b, "a"):
        with temporary_status(b, "b"):
            assert b.status == "b"
        assert b.status == "a"
    assert b.status == "idle"
@@ solution
from contextlib import contextmanager


class Robot:
    def __init__(self):
        self.status = "idle"


@contextmanager
def temporary_status(robot, status):
    previous = robot.status
    robot.status = status
    try:
        yield robot
    finally:
        robot.status = previous


r = Robot()
with temporary_status(r, "maintenance") as same:
    print(same.status)
print(r.status)
```

## Recap

- Comprehensions and built-ins (`enumerate`, `zip`, `any`, `sorted(key=)`) replace most manual loops.
- Generators for large or infinite data; context managers for guaranteed cleanup.
- Specific exceptions, custom error classes, `raise ... from`.
- GIL: threads for I/O, processes for CPU, asyncio for many connections.
- pytest: `assert`, `raises`, `parametrize`, fixtures. Add a regression test for every bug you fix.
