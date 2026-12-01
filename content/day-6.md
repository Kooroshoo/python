# Pythonic code

Interviewers notice whether you write Python or just write code in Python. Learn the Pythonic form of each pattern, plus the concurrency and testing questions that come up between tasks.

## Overview

| Topic | Use for | Syntax |
|---|---|---|
| Comprehensions | Build a collection in one line | `[r.id for r in robots if r.idle]` |
| `enumerate` and `zip` | Index and pairs without `range(len())` | `for i, r in enumerate(robots)` |
| `any` and `all` | Replace flag loops | `any(b < 20 for b in batteries)` |
| Sorting with `key` | Sort or pick by a field | `max(robots, key=lambda r: r.battery)` |
| Unpacking | Split values into names | `first, *rest = items` |
| `Counter` | Count items | `Counter(events).most_common(1)` |
| `*args` and `**kwargs` | Accept any arguments | `def log(*args, **kwargs)` |
| Type hints | Document inputs and outputs | `def find(rid: str) -> Robot \| None` |
| `Enum` | A fixed set of states | `Status.IDLE` |
| Generators | Produce items one at a time | `yield line` |
| Context managers | Guaranteed cleanup | `with open(path) as f:` |
| Exceptions | Handle specific errors | `except ValueError:` |
| Threads | Run waiting work at the same time | `ThreadPoolExecutor()` |
| Async | Many waits in one thread | `await asyncio.gather(...)` |
| pytest | Test your code | `assert`, `pytest.raises` |

**Not needed:** metaclasses, descriptors, `__slots__` and asyncio internals.

## Pythonic idioms

### Comprehensions: build a collection in one line

A comprehension builds a list, dict or set from another collection.

#### Using a loop

```python
robots = [("R1", 80), ("R2", 15), ("R3", 60)]

low = []
for rid, battery in robots:
    if battery < 50:
        low.append(rid)
print(low)   # ['R2']
```

#### Using a comprehension (preferred)

```python
robots = [("R1", 80), ("R2", 15), ("R3", 60)]

low = [rid for rid, battery in robots if battery < 50]
batteries = {rid: battery for rid, battery in robots}
print(low)         # ['R2']
print(batteries)   # {'R1': 80, 'R2': 15, 'R3': 60}
```

Switch back to a loop when the comprehension stops being readable.

---

### enumerate and zip: index and pairs

`enumerate` gives the index with each item. `zip` walks two lists together.

#### Using range(len())

```python
robots = ["R1", "R2"]
zones = ["A", "B"]

for i in range(len(robots)):
    print(i, robots[i], zones[i])
```

#### Using enumerate and zip (preferred)

```python
robots = ["R1", "R2"]
zones = ["A", "B"]

for i, robot in enumerate(robots):
    print(i, robot)        # 0 R1, then 1 R2

for robot, zone in zip(robots, zones):
    print(robot, zone)     # R1 A, then R2 B
```

`zip` stops at the shortest list.

---

### any and all: replace flag loops

`any` is true if at least one item matches. `all` is true if every item matches.

#### Using a flag

```python
batteries = [80, 15, 60]

low = False
for b in batteries:
    if b < 20:
        low = True
        break
print(low)   # True
```

#### Using any and all (preferred)

```python
batteries = [80, 15, 60]

print(any(b < 20 for b in batteries))   # True
print(all(b > 10 for b in batteries))   # True
```

Both stop as soon as the answer is known.

---

### Sorting with key: sort or pick by a field

`key` tells `sorted`, `min` and `max` what to compare.

```python
robots = [("R1", 80), ("R2", 15), ("R3", 80)]

print(sorted(robots, key=lambda r: r[1]))      # [('R2', 15), ('R1', 80), ('R3', 80)]
print(max(robots, key=lambda r: r[1]))         # ('R1', 80)

# highest battery first, then by id
print(sorted(robots, key=lambda r: (-r[1], r[0])))   # [('R1', 80), ('R3', 80), ('R2', 15)]
```

A tuple key sorts by the first value, then the next. A minus sign reverses a number.

---

### Unpacking: split values into names

Unpacking assigns each value in a tuple or list to its own name.

```python
x, y = 3, 4
x, y = y, x                    # swap
print(x, y)                    # 4 3

first, *rest = ["R1", "R2", "R3"]
print(first, rest)             # R1 ['R2', 'R3']

def position():
    return 3, 4                # returns a tuple

px, py = position()
print(px, py)                  # 3 4
```

---

### Counter: count items

`Counter` counts how often each item appears.

#### Using a dict

```python
events = ["move", "pick", "move", "drop", "move"]

counts = {}
for e in events:
    counts[e] = counts.get(e, 0) + 1
print(counts)   # {'move': 3, 'pick': 1, 'drop': 1}
```

#### Using Counter (preferred)

```python
from collections import Counter

events = ["move", "pick", "move", "drop", "move"]

counts = Counter(events)
print(counts["move"])          # 3
print(counts.most_common(1))   # [('move', 3)]
```

---

### *args and **kwargs: accept any arguments

`*args` collects extra positional arguments into a tuple. `**kwargs` collects keyword arguments into a dict.

```python
def log(message, *args, **kwargs):
    print(message, args, kwargs)

log("moved", "R1", 3.5, zone="north")   # moved ('R1', 3.5) {'zone': 'north'}

def move(robot_id, x, y):
    return f"{robot_id} -> ({x}, {y})"

point = (3, 4)
print(move("R1", *point))               # R1 -> (3, 4)
```

At a call site, `*` and `**` unpack a tuple or dict into arguments. Decorators use both to wrap any function.

---

### Type hints: document inputs and outputs

Type hints say what a function takes and returns.

#### Without type hints

```python
def find(robots, robot_id):
    for r in robots:
        if r["id"] == robot_id:
            return r
    return None
```

#### With type hints (preferred)

```python
def find(robots: list[dict], robot_id: str) -> dict | None:
    for r in robots:
        if r["id"] == robot_id:
            return r
    return None

print(find([{"id": "R1"}], "R1"))   # {'id': 'R1'}
```

Python doesn't check them when the code runs. Editors and tools like mypy do.

---

### Enum: a fixed set of states

An `Enum` gives each allowed value a name.

#### Using strings

```python
status = "idel"                  # typo, but no error
print(status == "idle")          # False
```

#### Using Enum (preferred)

```python
from enum import Enum

class Status(Enum):
    IDLE = "idle"
    BUSY = "busy"
    CHARGING = "charging"

status = Status.IDLE
print(status)                    # Status.IDLE
print(status is Status.IDLE)     # True
print(Status("busy"))            # Status.BUSY
# Status.IDEL                    # AttributeError: the typo is caught
```

Each member exists only once, so `is` is safe here.

## Generators and resources

### Generators: produce items one at a time

A function with `yield` returns a generator, which produces values only when asked.

#### Using a list

```python
def read_events(lines):
    events = []
    for line in lines:
        if line and not line.startswith("#"):
            events.append(line.split(","))
    return events

print(read_events(["# header", "R1,move", "R2,pick"]))   # [['R1', 'move'], ['R2', 'pick']]
```

#### Using a generator (preferred for large data)

```python
def read_events(lines):
    for line in lines:
        if line and not line.startswith("#"):
            yield line.split(",")

events = read_events(["# header", "R1,move", "R2,pick"])
print(next(events))   # ['R1', 'move']
print(list(events))   # [['R2', 'pick']]
print(list(events))   # [], already used up
```

A generator keeps one item in memory, so it can read huge files. It can only be used once.

---

### Context managers: guaranteed cleanup

`with` runs cleanup code when the block ends, even if it raises.

#### Using try/finally

```python
f = open("log.txt", "w")
try:
    f.write("R1 moved")
finally:
    f.close()
```

#### Using with (preferred)

```python
with open("log.txt", "w") as f:
    f.write("R1 moved")
print(f.closed)   # True
```

#### Writing your own

```python
from contextlib import contextmanager
import time

@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield
    finally:
        print(label, "done")

with timer("route planning"):
    sum(i * i for i in range(100_000))   # route planning done
```

Code before `yield` is setup. Code in `finally` is cleanup, and it runs even if the block raises.

---

### Exceptions: handle specific errors

Catch only the errors you expect, and raise your own for domain problems.

#### Catching everything

```python
def parse_battery(text):
    try:
        return int(text)
    except Exception:
        return 0                 # also hides real bugs

print(parse_battery(None))       # 0
```

#### Specific and custom (preferred)

```python
class RobotError(Exception):
    pass

class LowBatteryError(RobotError):
    pass

def check_battery(text):
    try:
        battery = int(text)
    except ValueError as err:
        raise RobotError(f"invalid battery: {text!r}") from err
    if battery < 20:
        raise LowBatteryError(f"battery at {battery}%")
    return battery

for text in ["85", "5", "abc"]:
    try:
        print("ok:", check_battery(text))
    except LowBatteryError as e:
        print("low:", e)
    except RobotError as e:
        print("error:", e)
```

`raise ... from err` keeps the original error in the traceback. A shared base class lets callers catch every robot error at once.

## Concurrency

### Threads: run waiting work at the same time

Threads let slow, waiting work (network, disk, sensors) overlap.

#### Without threads

```python norun
import time

def read_sensor(name):
    time.sleep(1)                  # waiting on I/O
    return f"{name} ok"

start = time.time()
results = [read_sensor(n) for n in ["lidar", "camera", "imu"]]
print(results, round(time.time() - start))   # [...] 3
```

#### With threads (preferred for I/O)

```python norun
import time
from concurrent.futures import ThreadPoolExecutor

def read_sensor(name):
    time.sleep(1)
    return f"{name} ok"

start = time.time()
with ThreadPoolExecutor() as pool:
    results = list(pool.map(read_sensor, ["lidar", "camera", "imu"]))
print(results, round(time.time() - start))   # [...] 1
```

The GIL lets only one thread run Python at a time, so threads help with waiting, not with heavy computation. Use processes for CPU work.

#### Using a lock

```python norun
import threading

count = 0
lock = threading.Lock()

def tick():
    global count
    for _ in range(100_000):
        with lock:                 # without it, updates can be lost
            count += 1

threads = [threading.Thread(target=tick) for _ in range(4)]
for t in threads:
    t.start()
for t in threads:
    t.join()
print(count)   # 400000
```

A lock lets only one thread at a time change shared state.

---

### Async: many waits in one thread

`async def` defines a coroutine. `await` pauses it while it waits, so others can run.

```python norun
import asyncio

async def read_sensor(name):
    await asyncio.sleep(1)
    return f"{name} ok"

async def main():
    results = await asyncio.gather(
        read_sensor("lidar"), read_sensor("camera"), read_sensor("imu"))
    print(results)   # all three in about 1 second

asyncio.run(main())
```

| Work | Use |
|---|---|
| A few slow calls (network, files) | Threads |
| Thousands of connections | Async |
| Heavy computation | Processes (`multiprocessing`) |

## Testing

### pytest: test your code

pytest runs every function named `test_*` and reports each failing `assert`.

```python norun
# test_robots.py
import pytest
from robots import TaskQueue, battery_level

@pytest.fixture
def queue():                       # a fresh queue for every test
    q = TaskQueue()
    q.push("low", 1)
    q.push("high", 9)
    return q

def test_pops_highest_priority(queue):
    assert queue.pop() == "high"

def test_empty_pop_raises():
    with pytest.raises(IndexError):
        TaskQueue().pop()

@pytest.mark.parametrize("percent, expected", [
    (90, "ok"),
    (20, "low"),
    (5, "critical"),
])
def test_battery_level(percent, expected):
    assert battery_level(percent) == expected
```

Run it with `pytest -q`. Test the normal case, edge cases (empty, one item, boundaries), invalid input, and every bug you fix.

## Quick-fire answers

Short answers to questions that come up between coding tasks.

<details><summary>List vs tuple?</summary>

Lists can change; tuples can't. Use tuples for fixed records and as dict keys.
</details>

<details><summary>Why is dict lookup O(1)?</summary>

A dict is a hash table: the key's hash points straight to its slot. Keys must be hashable. Dicts keep insertion order.
</details>

<details><summary>What is a decorator?</summary>

A function that wraps another function. `@log` above `def f` means `f = log(f)`. Use `functools.wraps` to keep the original name.
</details>

<details><summary>What does `if __name__ == "__main__":` do?</summary>

The block runs only when the file is run directly, not when it's imported.
</details>

<details><summary>What is the GIL?</summary>

A lock in CPython that lets one thread run Python at a time. Threads still help with I/O; use processes for CPU-heavy work.
</details>

<details><summary>How does Python manage memory?</summary>

Reference counting frees most objects as soon as nothing uses them. A garbage collector cleans up reference cycles.
</details>

<details><summary>EAFP vs LBYL?</summary>

"Easier to ask forgiveness than permission" (`try/except`) vs "look before you leap" (`if` first). Python usually prefers EAFP.
</details>

<details><summary>How do you test code that talks to hardware?</summary>

Pass the hardware in as a dependency and use a fake or `unittest.mock` in tests, as with dependency injection on Day 3.
</details>

<details><summary>What does `@functools.lru_cache` do?</summary>

It remembers a function's results, so repeated calls with the same arguments return instantly.
</details>

<details><summary>`logging` or `print`?</summary>

`logging`: it has levels, timestamps and can be switched off or sent to a file without changing the code.
</details>

## Exercises

```quiz
? What does this print?
~~~
robots = [("R1", 80), ("R2", 15), ("R3", 60)]
print([rid for rid, b in robots if b > 50])
~~~
* `['R1', 'R3']`
- `['R2']`
- `[80, 60]`
- `[('R1', 80), ('R3', 60)]`
> The comprehension keeps the id of every robot with more than 50% battery.

? What does this print?
~~~
print(list(zip(["R1", "R2", "R3"], ["A", "B"])))
~~~
- `[('R1', 'A'), ('R2', 'B'), ('R3', None)]`
* `[('R1', 'A'), ('R2', 'B')]`
- `ValueError`
- `[('R1', 'R2', 'R3'), ('A', 'B')]`
> `zip` stops at the shortest list.

? What does this print?
~~~
print(any([]), all([]))
~~~
- `True True`
- `False False`
* `False True`
- `True False`
> `any` needs at least one true item. `all` is true when nothing fails, which includes an empty list.

? What does this print?
~~~
robots = [("R1", 80), ("R2", 95), ("R3", 80)]
print(sorted(robots, key=lambda r: (-r[1], r[0]))[0])
~~~
* `('R2', 95)`
- `('R1', 80)`
- `('R3', 80)`
- `('R2', -95)`
> `-r[1]` sorts by battery, highest first. The key doesn't change the items.

? What does `first, *rest = [1, 2, 3, 4]` give?
* `first = 1`, `rest = [2, 3, 4]`
- `first = 1`, `rest = (2, 3, 4)`
- `first = [1]`, `rest = [2, 3, 4]`
- `SyntaxError`
> Starred assignment always collects into a list.

? What does `Counter(["a", "b", "a"]).most_common(1)` return?
- `'a'`
- `('a', 2)`
* `[('a', 2)]`
- `{'a': 2}`
> It always returns a list of `(item, count)` tuples.

? In `def f(*args, **kwargs)`, what types are `args` and `kwargs`?
- `list` and `dict`
* `tuple` and `dict`
- `tuple` and `list`
- `dict` and `dict`
> Extra positional arguments arrive as a tuple, keyword arguments as a dict.

? What happens when you call `double("4")`?
~~~
def double(x: int) -> int:
    return x * 2
~~~
- `TypeError`
* It returns `'44'`
- It returns `8`
- `ValueError`
> Python doesn't enforce type hints at runtime. Tools like mypy would flag the call.

? Why use an `Enum` for robot states instead of strings?
- It's faster than a string
* A typo raises an error instead of silently creating a new state
- It can store any value
- Strings can't be compared
> `Status.IDEL` fails immediately; `"idel"` is just another string.

? What does this print?
~~~
gen = (n * 2 for n in range(3))
print(sum(gen), sum(gen))
~~~
- `6 6`
* `6 0`
- `0 6`
- `TypeError`
> A generator can only be used once. The second `sum` sees no items.

? You need to process a 50 GB log file line by line. Best approach?
- `f.readlines()` into a list, then loop
* Loop over the file object, or a generator, so only one line is in memory
- Load it into a dict first
- Use threads to read it into memory faster
> File objects are lazy, just like generators.

? Inside a `@contextmanager` function, where does cleanup go so it runs even when the `with` block raises?
- Before `yield`
- After `yield`, with no `try`
* In a `finally` around the `yield`
- In `__init__`
> Without `try/finally`, an error in the `with` block skips the code after `yield`.

? What does `raise ConfigError("bad file") from err` add?
- It hides `err`
* It keeps `err` as the cause, so the original error stays in the traceback
- It retries the operation
- It turns the error into a warning
> Use it when turning low-level errors into domain errors.

? Which workload benefits from processes rather than threads?
- Downloading 100 web pages
- Waiting on database queries
* Heavy number crunching
- Reading many small files
> The GIL lets one thread run Python at a time. Separate processes each get their own.

? Two threads both run `count += 1` 1,000 times on a shared `count`. What can happen?
- It's always exactly 2,000
* It can end up below 2,000
- It raises `RuntimeError`
- It can end up above 2,000
> `count += 1` is a read and a write. Without a lock, one thread can overwrite the other's update.

? A service keeps 10,000 network connections open, mostly waiting. Best fit?
- One thread per connection
- `multiprocessing`
* `asyncio`
- A single loop with `time.sleep`
> Async handles thousands of waits in one thread, far cheaper than thousands of threads.

? Best pytest tool to run the same test with ten input and expected pairs?
- A `for` loop inside one test
- Ten copied tests
* `@pytest.mark.parametrize`
- A fixture
> Each case is reported separately, and adding a case is one line.
```

```drill
@@ title Code exercises
title: Make it Pythonic
kind: build
time: 10 min
@@ prompt
Each function shows a loop version in comments. Rewrite each one in one or two lines with a comprehension, `enumerate`, `zip` or `any`.
@@ starter
def low_battery(robots):
    # result = []
    # for r in robots:
    #     if r["battery"] < 50:
    #         result.append(r["id"])
    # return result
    pass


def battery_by_id(robots):
    # result = {}
    # for r in robots:
    #     result[r["id"]] = r["battery"]
    # return result
    pass


def any_offline(robots):
    # for r in robots:
    #     if not r["online"]:
    #         return True
    # return False
    pass


def numbered(robots):
    # result = []
    # for i in range(len(robots)):
    #     result.append(f"{i + 1}. {robots[i]['id']}")
    # return result
    pass


def zone_by_id(robots, zones):
    # result = {}
    # for i in range(len(robots)):
    #     result[robots[i]["id"]] = zones[i]
    # return result
    pass


robots = [{"id": "R1", "battery": 80, "online": True},
          {"id": "R2", "battery": 15, "online": False}]
print(low_battery(robots))              # ['R2']
print(battery_by_id(robots))            # {'R1': 80, 'R2': 15}
print(any_offline(robots))              # True
print(numbered(robots))                 # ['1. R1', '2. R2']
print(zone_by_id(robots, ["A", "B"]))   # {'R1': 'A', 'R2': 'B'}
@@ tests
ROBOTS = [{"id": "R1", "battery": 80, "online": True},
          {"id": "R2", "battery": 15, "online": False},
          {"id": "R3", "battery": 40, "online": True}]

def test_low_battery():
    assert low_battery(ROBOTS) == ["R2", "R3"]

def test_battery_by_id():
    assert battery_by_id(ROBOTS) == {"R1": 80, "R2": 15, "R3": 40}

def test_any_offline():
    assert any_offline(ROBOTS) is True
    assert any_offline(ROBOTS[:1]) is False

def test_numbered():
    assert numbered(ROBOTS) == ["1. R1", "2. R2", "3. R3"]

def test_zone_by_id():
    assert zone_by_id(ROBOTS, ["A", "B", "C"]) == {"R1": "A", "R2": "B", "R3": "C"}
@@ solution
def low_battery(robots):
    return [r["id"] for r in robots if r["battery"] < 50]


def battery_by_id(robots):
    return {r["id"]: r["battery"] for r in robots}


def any_offline(robots):
    return any(not r["online"] for r in robots)


def numbered(robots):
    return [f"{i}. {r['id']}" for i, r in enumerate(robots, start=1)]


def zone_by_id(robots, zones):
    return {r["id"]: zone for r, zone in zip(robots, zones)}


robots = [{"id": "R1", "battery": 80, "online": True},
          {"id": "R2", "battery": 15, "online": False}]
print(low_battery(robots))
print(battery_by_id(robots))
print(any_offline(robots))
print(numbered(robots))
print(zone_by_id(robots, ["A", "B"]))
@@ hint
`enumerate(robots, start=1)` counts from 1. `zip(robots, zones)` pairs each robot with its zone.
@@@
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
@@@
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
@@@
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
@@@
title: Robot errors
kind: build
time: 10 min
@@ prompt
Robots are stored as `{robot_id: task}`, where the task is `None` while the robot is idle.

- Add `RobotBusyError` and `UnknownRobotError`, both subclasses of `RobotError`.
- `assign(robots, robot_id, task)` raises `UnknownRobotError("unknown: R7")` for an unknown id and `RobotBusyError("busy: R2")` if the robot already has a task. Otherwise it sets the task.
- `try_assign` calls `assign` and returns `"ok"`, or the error message. It catches only `RobotError`, so other errors still raise.
@@ starter
class RobotError(Exception):
    pass


def assign(robots, robot_id, task):
    pass


def try_assign(robots, robot_id, task):
    pass


robots = {"R1": None, "R2": "T9"}
print(try_assign(robots, "R1", "T1"))   # ok
print(try_assign(robots, "R2", "T2"))   # busy: R2
print(try_assign(robots, "R7", "T3"))   # unknown: R7
@@ tests
def test_assigns_an_idle_robot():
    robots = {"R1": None}
    assign(robots, "R1", "T1")
    assert robots == {"R1": "T1"}

def test_unknown_robot_raises():
    with raises(UnknownRobotError):
        assign({"R1": None}, "R7", "T1")

def test_busy_robot_raises():
    with raises(RobotBusyError):
        assign({"R2": "T9"}, "R2", "T1")

def test_both_are_robot_errors():
    assert issubclass(UnknownRobotError, RobotError)
    assert issubclass(RobotBusyError, RobotError)

def test_try_assign_messages():
    robots = {"R1": None, "R2": "T9"}
    assert try_assign(robots, "R1", "T1") == "ok"
    assert try_assign(robots, "R2", "T2") == "busy: R2"
    assert try_assign(robots, "R7", "T3") == "unknown: R7"

def test_other_errors_still_raise():
    with raises(TypeError):
        try_assign(None, "R1", "T1")
@@ solution
class RobotError(Exception):
    pass


class RobotBusyError(RobotError):
    pass


class UnknownRobotError(RobotError):
    pass


def assign(robots, robot_id, task):
    if robot_id not in robots:
        raise UnknownRobotError(f"unknown: {robot_id}")
    if robots[robot_id] is not None:
        raise RobotBusyError(f"busy: {robot_id}")
    robots[robot_id] = task


def try_assign(robots, robot_id, task):
    try:
        assign(robots, robot_id, task)
    except RobotError as e:
        return str(e)
    return "ok"


robots = {"R1": None, "R2": "T9"}
print(try_assign(robots, "R1", "T1"))
print(try_assign(robots, "R2", "T2"))
print(try_assign(robots, "R7", "T3"))
@@ hint
`except RobotError` also catches its subclasses. `str(e)` gives the message passed to the error.
@@@
title: Write the tests
kind: build
time: 10 min
@@ prompt
`battery_level(percent)` returns `"critical"` below 10, `"low"` below 30 and `"ok"` otherwise. It raises `ValueError` outside 0–100.

Write `check(level)`, a test full of `assert` statements. It should pass for the correct `battery_level`, and fail for each broken version the checker tries: wrong boundaries, or no error for invalid input.
@@ starter
def battery_level(percent):
    if not 0 <= percent <= 100:
        raise ValueError(percent)
    if percent < 10:
        return "critical"
    if percent < 30:
        return "low"
    return "ok"


def check(level):
    assert level(50) == "ok"


check(battery_level)
print("tests pass")
@@ tests
def _fails(level):
    try:
        check(level)
    except Exception:
        return True
    return False

def _mutant(critical, low, validate=True):
    def level(percent):
        if validate and not 0 <= percent <= 100:
            raise ValueError(percent)
        if critical(percent):
            return "critical"
        if low(percent):
            return "low"
        return "ok"
    return level

def test_correct_version_passes():
    check(battery_level)

def test_catches_wrong_critical_boundary():
    assert _fails(_mutant(lambda p: p <= 10, lambda p: p < 30))

def test_catches_wrong_low_boundary():
    assert _fails(_mutant(lambda p: p < 10, lambda p: p < 20))

def test_catches_missing_validation():
    assert _fails(_mutant(lambda p: p < 10, lambda p: p < 30, validate=False))
@@ solution
def battery_level(percent):
    if not 0 <= percent <= 100:
        raise ValueError(percent)
    if percent < 10:
        return "critical"
    if percent < 30:
        return "low"
    return "ok"


def check(level):
    assert level(0) == "critical"
    assert level(9) == "critical"
    assert level(10) == "low"
    assert level(29) == "low"
    assert level(30) == "ok"
    assert level(100) == "ok"
    for bad in (-1, 101):
        try:
            level(bad)
        except ValueError:
            pass
        else:
            raise AssertionError(f"{bad} should raise ValueError")


check(battery_level)
print("tests pass")
@@ hint
Test both sides of every boundary (9 and 10, 29 and 30), plus 0 and 100. To check an error, call it inside `try`, and fail in the `else` branch if nothing was raised.
@@ followup
<details><summary>How would this look in pytest?</summary>

Use `@pytest.mark.parametrize` for the input and expected pairs, and `with pytest.raises(ValueError):` for invalid input.
</details>
```
