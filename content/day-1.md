# Data structures

Choosing the right container is the fastest way to look strong in a Python interview. Most "algorithm" questions are really a dictionary, a set, a queue or a heap in disguise. Learn these nine tools and the cost of their operations, and you can handle most of them.

## Today at a glance

| Need | Use | Key operation cost | Interview frequency |
|---|---|---|---|
| Ordered items, index access | `list` | append O(1), `x in list` O(n) | Every interview |
| Fixed record, dict key | `tuple` | hashable if its items are | Very common |
| Look up by key, group, count | `dict` | get/set/`in` O(1) | Every interview |
| Uniqueness, fast membership | `set` | add/`in` O(1) | Very common |
| FIFO queue, BFS | `collections.deque` | append/popleft O(1) | Common |
| Highest/lowest first | `heapq` | push/pop O(log n) | Common |
| Frequencies | `collections.Counter` | build O(n) | Common |
| Group into lists | `collections.defaultdict(list)` | O(1) per item | Common |
| Plain data objects | `@dataclass` | — | Very common |

**Skip for now:** linked lists, tries, segment trees, `array`, `bisect` details. They rarely come up in practical Python interviews.

## The core containers

### Big-O you must know

You will be asked "what's the complexity?" in almost every interview. These six rows answer most of those questions.

| Operation | `list` | `dict` / `set` |
|---|---|---|
| Add to end / insert key | O(1) | O(1) |
| Look up by index / key | O(1) | O(1) |
| `x in container` | **O(n)** | **O(1)** |
| Remove from front `pop(0)` | **O(n)** | — |
| Remove by value / key | O(n) | O(1) |
| Sort | O(n log n) | — |

The single most useful optimisation in interviews: **replace `x in some_list` inside a loop with `x in some_set`.** That turns O(n²) into O(n).

```python
import time

items = list(range(20_000))
as_list, as_set = items, set(items)

start = time.perf_counter()
hits = sum(1 for x in range(0, 20_000, 7) if x in as_list)
print(f"list: {time.perf_counter() - start:.4f}s")

start = time.perf_counter()
hits = sum(1 for x in range(0, 20_000, 7) if x in as_set)
print(f"set:  {time.perf_counter() - start:.4f}s")
```

### list and tuple

A `list` is an ordered, mutable sequence. A `tuple` is an ordered, **immutable** sequence. Use tuples for fixed records like coordinates `(x, y)`.

```python
nums = [5, 2, 8, 1]
nums.append(3)            # [5, 2, 8, 1, 3]
print(nums[0], nums[-1])  # first and last: 5 3
print(nums[1:3])          # slice: [2, 8]
print(nums[::-1])         # reversed copy

squares = [n * n for n in nums if n > 2]   # list comprehension
print(squares)

point = (3, 4)
x, y = point              # tuple unpacking
print(x, y)
```

**Sorting** is the classic trap: `list.sort()` sorts in place and returns `None`. `sorted()` returns a new list.

```python
tasks = [("T1", 3), ("T2", 5), ("T3", 1)]

by_priority = sorted(tasks, key=lambda t: t[1], reverse=True)
print(by_priority)        # highest priority first

result = tasks.sort(key=lambda t: t[1])
print(result)             # None, a very common bug
print(tasks)              # sorted in place
```

### dict

A `dict` maps keys to values with O(1) average lookup. It is the most used data structure in interviews: lookups by ID, counting, grouping, caching.

```python
robots = {"R1": (0, 0), "R2": (5, 5)}

robots["R3"] = (9, 1)               # add or overwrite
print(robots["R1"])                 # KeyError if missing
print(robots.get("R9"))             # None instead of KeyError
print(robots.get("R9", (0, 0)))     # with a default

for robot_id, pos in robots.items():
    print(robot_id, pos)

print("R2" in robots)               # O(1) key check
```

Grouping with a plain dict, the pattern from the screenshot:

```python
tasks = [(1, "north"), (2, "south"), (3, "north"), (4, "east"), (5, "south")]

groups = {}
for task_id, zone in tasks:
    if zone not in groups:
        groups[zone] = []
    groups[zone].append(task_id)

print(groups)
```

Dict keys (and set items) must be **hashable**: `str`, `int`, `float`, `bool`, `None` and tuples of hashable values. Lists, dicts and sets can't be keys because they can change.

```python
grid = {(0, 0): "dock", (1, 2): "shelf"}   # tuple keys are fine
print(grid[(1, 2)])

try:
    bad = {[1, 2]: "value"}
except TypeError as e:
    print("TypeError:", e)
```

### set

A `set` holds unique, hashable values with O(1) membership. Use it to remove duplicates, track "seen" items, or compare collections.

```python
seen = set()
for n in [4, 2, 7, 2, 9, 4]:
    if n in seen:
        print("duplicate:", n)
    seen.add(n)

a, b = {1, 2, 3}, {2, 3, 4}
print(a & b)   # intersection {2, 3}
print(a | b)   # union {1, 2, 3, 4}
print(a - b)   # difference {1}
```

Sets are unordered, so don't rely on their print order. Use `sorted(my_set)` when order matters.

## The collections toolkit

### deque: FIFO queue

`list.pop(0)` is O(n) because every remaining element shifts left. `collections.deque` pops from either end in O(1). Use it for queues and breadth-first search (BFS).

```python
from collections import deque

queue = deque()
queue.append("A")
queue.append("B")
queue.append("C")

print(queue.popleft())   # A, first in, first out
print(queue)             # deque(['B', 'C'])

recent = deque(maxlen=3) # keeps only the last 3 items
for event in ["e1", "e2", "e3", "e4"]:
    recent.append(event)
print(list(recent))      # ['e2', 'e3', 'e4']
```

### heapq: priority queue

`heapq` turns a list into a **min-heap**: `heappop` always returns the smallest item. It isn't a sorted list, only `heap[0]` is guaranteed to be the smallest.

```python
import heapq

heap = []
for n in [5, 2, 8, 1]:
    heapq.heappush(heap, n)

print(heapq.heappop(heap))        # 1
print(heapq.heappop(heap))        # 2
print(heapq.nsmallest(2, [7, 3, 9, 1]))
```

Two tricks you need for task schedulers:

1. **Highest priority first:** push `-priority`.
2. **Stable ties:** add an increasing counter so equal priorities come out in insertion order, and the task objects themselves are never compared.

```python
import heapq
import itertools

counter = itertools.count()
heap = []
for task_id, priority in [("T1", 5), ("T2", 10), ("T3", 5)]:
    heapq.heappush(heap, (-priority, next(counter), task_id))

while heap:
    neg_priority, _, task_id = heapq.heappop(heap)
    print(task_id, -neg_priority)   # T2 10, T1 5, T3 5
```

| Operation | Cost |
|---|---|
| `heappush` / `heappop` | O(log n) |
| `heapify(list)` | O(n) |
| Peek smallest `heap[0]` | O(1) |

### Counter and defaultdict

`Counter` counts things. `defaultdict(list)` creates a missing key's value for you, so grouping takes one line.

```python
from collections import Counter, defaultdict

votes = ["A", "B", "A", "C", "A", "B"]
counts = Counter(votes)
print(counts)                    # Counter({'A': 3, 'B': 2, 'C': 1})
print(counts.most_common(1))     # [('A', 3)], a list of tuples
winner, n = counts.most_common(1)[0]
print(winner, n)

groups = defaultdict(list)
for name in ["Ana", "Ben", "Alex"]:
    groups[name[0]].append(name)
print(dict(groups))              # {'A': ['Ana', 'Alex'], 'B': ['Ben']}
```

### dataclass

`@dataclass` writes `__init__`, `__repr__` and `__eq__` for you. Use it for "plain data" objects like tasks and robots.

```python
from dataclasses import dataclass, field

@dataclass
class Task:
    id: str
    priority: int
    tags: list[str] = field(default_factory=list)   # NOT tags: list = []

t1 = Task("T1", 5)
t2 = Task("T2", 3)
t1.tags.append("urgent")

print(t1)             # Task(id='T1', priority=5, tags=['urgent'])
print(t2.tags)        # [] since each instance gets its own list
print(t1 == Task("T1", 5, ["urgent"]))   # True, __eq__ compares fields
```

Type hints like `priority: int` document intent but are **not enforced** at runtime.

## Exercises

Start with the quiz, then do the live-coding tasks in order. Press **Check** to run the hidden tests.

```quiz
? Why is `deque.popleft()` preferred over `list.pop(0)` for a queue?
- `deque` keeps items sorted
* `popleft()` is O(1); `pop(0)` is O(n) because every element shifts
- `list.pop(0)` raises an error on large lists
- `deque` uses less memory per item
> Removing from the front of a list moves every remaining element one slot left.

? What does `heapq.heappop(heap)` return?
- The largest item
- The most recently pushed item
* The smallest item
- A random item
> `heapq` is a min-heap. Push `-priority` to get the largest first.

? Why add an `itertools.count()` value to heap entries like `(-priority, next(counter), task)`?
- It makes pushing faster
* Equal priorities come out in insertion order, and the task objects are never compared
- `heapq` requires exactly three values
- It turns the min-heap into a max-heap
> Tuples compare left to right. A unique counter breaks ties before Python ever tries `task < task`.

? What does this print?
~~~
counts = {}
for ch in "banana":
    counts[ch] = counts.get(ch, 0) + 1
print(counts)
~~~
* `{'b': 1, 'a': 3, 'n': 2}`
- `{'a': 3, 'b': 1, 'n': 2}`
- `KeyError: 'b'`
- `{'b': 0, 'a': 2, 'n': 1}`
> `get(ch, 0)` returns 0 for a new key, so there's no `KeyError`. Dicts keep insertion order: b, a, n.

? What does `Counter(["a", "b", "a"]).most_common(1)` return?
- `'a'`
- `('a', 2)`
* `[('a', 2)]`
- `{'a': 2}`
> It always returns a **list** of `(item, count)` tuples. Use `most_common(1)[0]` to unpack.

? Which of these can be a dictionary key?
- `[1, 2]`
- `{"x": 1}`
* `(1, "a")`
- `(1, [2])`
> Keys must be hashable. A tuple is hashable only if everything inside it is.

? What is printed?
~~~
nums = [3, 1, 2]
result = nums.sort()
print(result)
~~~
- `[1, 2, 3]`
* `None`
- `[3, 1, 2]`
- `TypeError`
> `list.sort()` sorts in place and returns `None`. Use `sorted(nums)` for a new list.

? You check `if user_id in banned:` inside a loop over 1 million requests. What type should `banned` be?
- `list`, since it keeps order
- `tuple`, since it's immutable
* `set`, since membership is O(1)
- `str`, joined with commas
> `in` on a list scans every item (O(n)); on a set it's a hash lookup (O(1)).

? Why use `field(default_factory=list)` in a dataclass?
- It makes the field required
- It sorts the list automatically
* Each instance gets its own new list instead of sharing one
- Dataclasses can't contain lists otherwise
> A plain `= []` default would be one list shared by every instance (dataclasses actually refuse it with a `ValueError`).
```

```exercise
title: Two sum
kind: build
time: 10 min
@@ prompt
Return the indices `(i, j)` with `i < j` of the two numbers in `nums` that add up to `target`. Return `None` if no pair exists.

Aim for **O(n)** with a dictionary that maps value → index. This is one of the most-asked warm-up questions.
@@ starter
def two_sum(nums, target):
    # TODO: use a dict that remembers {value: index} for numbers you've seen
    pass


print(two_sum([2, 7, 11, 15], 9))   # (0, 1)
@@ tests
def test_basic():
    assert two_sum([2, 7, 11, 15], 9) == (0, 1)

def test_pair_later_in_list():
    assert two_sum([3, 2, 4], 6) == (1, 2)

def test_duplicate_values():
    assert two_sum([3, 3], 6) == (0, 1)

def test_negative_numbers():
    assert two_sum([-4, 8, 1, 5], 1) == (0, 3)

def test_no_pair_returns_none():
    assert two_sum([1, 2, 3], 100) is None

def test_empty_list():
    assert two_sum([], 5) is None
@@ solution
def two_sum(nums, target):
    seen = {}                      # value -> index
    for i, n in enumerate(nums):
        need = target - n
        if need in seen:
            return (seen[need], i)
        seen[n] = i
    return None


print(two_sum([2, 7, 11, 15], 9))
@@ hint
For each number `n`, the partner you need is `target - n`. Check the dict for the partner **before** storing `n`, which handles `[3, 3]` correctly.
```

```exercise
title: Group task IDs by zone
kind: build
time: 5 min
@@ prompt
Given `(task_id, zone)` pairs, return a dict mapping each zone to the list of its task IDs, **in input order**. Try it with `defaultdict(list)`.
@@ starter
from collections import defaultdict


def group_by_zone(tasks):
    pass


tasks = [(1, "north"), (2, "south"), (3, "north"), (4, "east"), (5, "south")]
print(group_by_zone(tasks))
@@ tests
def test_groups():
    tasks = [(1, "north"), (2, "south"), (3, "north"), (4, "east"), (5, "south")]
    assert group_by_zone(tasks) == {"north": [1, 3], "south": [2, 5], "east": [4]}

def test_empty():
    assert group_by_zone([]) == {}

def test_single_zone_keeps_order():
    assert group_by_zone([(3, "a"), (1, "a"), (2, "a")]) == {"a": [3, 1, 2]}
@@ solution
from collections import defaultdict


def group_by_zone(tasks):
    groups = defaultdict(list)
    for task_id, zone in tasks:
        groups[zone].append(task_id)
    return dict(groups)


tasks = [(1, "north"), (2, "south"), (3, "north"), (4, "east"), (5, "south")]
print(group_by_zone(tasks))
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
title: First repeated item
kind: build
time: 5 min
@@ prompt
Return the first item that appears for the **second time** while scanning left to right, or `None` if all items are unique. For `[3, 1, 4, 1, 3]` the answer is `1`, because the second `1` (index 3) comes before the second `3` (index 4).
@@ starter
def first_repeat(items):
    pass


print(first_repeat([3, 1, 4, 1, 3]))   # 1
@@ tests
def test_example():
    assert first_repeat([3, 1, 4, 1, 3]) == 1

def test_no_repeats():
    assert first_repeat([1, 2, 3]) is None

def test_strings():
    assert first_repeat(["R1", "R2", "R2", "R1"]) == "R2"

def test_empty():
    assert first_repeat([]) is None

def test_falsy_items_still_count():
    assert first_repeat([0, 0]) == 0
@@ solution
def first_repeat(items):
    seen = set()
    for item in items:
        if item in seen:
            return item
        seen.add(item)
    return None


print(first_repeat([3, 1, 4, 1, 3]))
```

```exercise
title: Priority task queue
kind: build
time: 15 min
@@ prompt
Build a `TaskQueue` on top of `heapq`:

- `push(task_id, priority)`: a **higher** priority number is more urgent.
- `pop()`: return the most urgent task ID. Equal priorities come out in the order they were pushed. Raise `IndexError` if the queue is empty.
- `len(queue)`: the number of tasks waiting.
@@ starter
import heapq
import itertools


class TaskQueue:
    def __init__(self):
        pass

    def push(self, task_id, priority):
        pass

    def pop(self):
        pass

    def __len__(self):
        return 0


q = TaskQueue()
q.push("T1", 5)
q.push("T2", 10)
q.push("T3", 5)
print(q.pop(), q.pop(), q.pop())   # T2 T1 T3
@@ tests
def test_highest_priority_first():
    q = TaskQueue()
    q.push("low", 1)
    q.push("high", 9)
    q.push("mid", 5)
    assert [q.pop(), q.pop(), q.pop()] == ["high", "mid", "low"]

def test_ties_are_fifo():
    q = TaskQueue()
    for t in ["A", "B", "C"]:
        q.push(t, 3)
    assert [q.pop(), q.pop(), q.pop()] == ["A", "B", "C"]

def test_len_tracks_items():
    q = TaskQueue()
    assert len(q) == 0
    q.push("A", 1)
    q.push("B", 2)
    assert len(q) == 2
    q.pop()
    assert len(q) == 1

def test_pop_empty_raises_index_error():
    with raises(IndexError):
        TaskQueue().pop()

def test_queues_are_independent():
    a, b = TaskQueue(), TaskQueue()
    a.push("only-in-a", 1)
    assert len(b) == 0
@@ solution
import heapq
import itertools


class TaskQueue:
    def __init__(self):
        self._heap = []
        self._counter = itertools.count()

    def push(self, task_id, priority):
        heapq.heappush(self._heap, (-priority, next(self._counter), task_id))

    def pop(self):
        if not self._heap:
            raise IndexError("pop from empty TaskQueue")
        _, _, task_id = heapq.heappop(self._heap)
        return task_id

    def __len__(self):
        return len(self._heap)


q = TaskQueue()
q.push("T1", 5)
q.push("T2", 10)
q.push("T3", 5)
print(q.pop(), q.pop(), q.pop())
@@ hint
Store `(-priority, next(counter), task_id)`. `heapq.heappop` on an empty list already raises `IndexError`, but an explicit check gives a clearer message.
```

```exercise
title: Shortest path on a grid (stretch)
kind: build
time: 20 min
@@ prompt
A warehouse floor is a list of strings: `.` is free, `#` is a shelf. Return the **minimum number of steps** (up, down, left or right) from `start` to `goal`, both given as `(row, col)`. Return `-1` if the goal can't be reached.

This is breadth-first search: a `deque` of positions plus a `set` of visited cells. It's a top-10 interview pattern.
@@ starter
from collections import deque


def shortest_path(grid, start, goal):
    pass


floor = [
    "..#.",
    "..#.",
    "....",
]
print(shortest_path(floor, (0, 0), (0, 3)))   # 7
@@ tests
FLOOR = ["..#.", "..#.", "...."]

def test_route_around_shelves():
    assert shortest_path(FLOOR, (0, 0), (0, 3)) == 7

def test_start_equals_goal():
    assert shortest_path(FLOOR, (1, 1), (1, 1)) == 0

def test_unreachable():
    assert shortest_path([".#.", "###", "..."], (0, 0), (2, 2)) == -1

def test_straight_line():
    assert shortest_path(["....."], (0, 0), (0, 4)) == 4

def test_does_not_walk_off_the_grid():
    assert shortest_path(["..", ".."], (0, 0), (1, 1)) == 2
@@ solution
from collections import deque


def shortest_path(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    queue = deque([(start, 0)])
    visited = {start}
    while queue:
        (r, c), steps = queue.popleft()
        if (r, c) == goal:
            return steps
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "." and (nr, nc) not in visited:
                visited.add((nr, nc))
                queue.append(((nr, nc), steps + 1))
    return -1


floor = ["..#.", "..#.", "...."]
print(shortest_path(floor, (0, 0), (0, 3)))
@@ hint
Put `(position, steps)` in the deque. Pop from the left, and for each of the 4 neighbours that is inside the grid, free, and not visited: mark it visited and append it with `steps + 1`.
```

## Recap

- `dict` and `set` give O(1) lookups. Reach for them first.
- `deque` for queues, `heapq` (with `-priority` and a counter) for priorities.
- `Counter` for frequencies, `defaultdict(list)` for grouping.
- `@dataclass` with `field(default_factory=list)` for data objects.
- `list.sort()` returns `None`; `sorted()` returns a new list.
