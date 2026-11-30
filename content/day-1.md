# Data structures

Most interview problems come down to picking the right structure. Learn when to use each one, and its Big-O.

## Overview

| Structure | Use for | Fast | Slow |
|---|---|---|---|
| `list` | A sequence of items | O(1) `l[i]`, `append`, `pop()` | O(n) `in`, `pop(0)`, `insert(0, x)` |
| `set` | Unique items | O(1) `add`, `remove`, `in` | — |
| `dict` | Lookup by key | O(1) `d[k]`, `d[k] = v`, `in` | — |
| `deque` | Queue | O(1) `append`, `popleft` | O(n) `in` |
| `heapq` | Priority queue | O(log n) `heappush`, `heappop` | O(n) `in` |
| `dataclass` | Data objects | — | — |

**Not needed:** linked lists, trees and graphs. They're LeetCode-style topics, outside this interview's scope.

## Core structures

### Stack: last in, first out

A stack removes the most recently added item first.

#### Using a list

```python
stack = []
stack.append("A")
stack.append("B")
stack.append("C")

last = stack.pop()
print(last)    # C
print(stack)   # ['A', 'B']
```

`append()` and `pop()` both work at the end of the list, so both are O(1).

---

### Queue: first in, first out

A queue removes items in the order they were added.

#### Using a list

```python
queue = []
queue.append("A")
queue.append("B")
queue.append("C")

first = queue.pop(0)
print(first)   # A
print(queue)   # ['B', 'C']
```

`append()` adds to the end and `pop(0)` removes from the front. But `pop(0)` is O(n): every remaining item has to shift.

#### Using `deque` (preferred)

```python
from collections import deque

queue = deque()
queue.append("A")
queue.append("B")
queue.append("C")

first = queue.popleft()
print(first)   # A
```

`popleft()` is O(1). Use `deque` whenever items leave in the order they arrive.

---

### Priority queue: most urgent first
A priority queue always removes the most important item next.

#### Using `heapq`

`heapq` is a **min-heap**: the smallest item comes out first.

```python
import heapq

heap = []
heapq.heappush(heap, 5)
heapq.heappush(heap, 2)
heapq.heappush(heap, 8)

print(heapq.heappop(heap))   # 2
print(heapq.heappop(heap))   # 5
```

For highest priority first, push the negative: `heapq.heappush(heap, -priority)`.

#### Ties: keep insertion order

Add a counter so equal priorities come out in the order they were added.

```python
import heapq
import itertools

counter = itertools.count()
heap = []
heapq.heappush(heap, (-5, next(counter), "T1"))
heapq.heappush(heap, (-5, next(counter), "T2"))

print(heapq.heappop(heap))   # (-5, 0, 'T1')
```

`heappush` and `heappop` are O(log n).

---

### Hash map: look up by key

A hash map stores each value under a key, so you can find it directly.

#### Using a dict

```python
robots = {}
robots["r1"] = "idle"
robots["r2"] = "busy"

status = robots["r1"]
print(status)   # idle
print(robots)   # {'r1': 'idle', 'r2': 'busy'}
```

Adding and looking up are O(1). `robots.get("r3")` returns `None` instead of raising a `KeyError`.

Keys must be hashable: a tuple like `(1, 2)` works, a list like `[1, 2]` doesn't.

---

### Grouping: items by key

Collect items that share a key, like names by their first letter.

#### Using a dict

```python
groups = {}

for name in ["Ana", "Ben", "Alex"]:
    letter = name[0]
    if letter not in groups:
        groups[letter] = []
    groups[letter].append(name)

print(groups)   # {'A': ['Ana', 'Alex'], 'B': ['Ben']}
```

#### Using `defaultdict` (preferred)

```python
from collections import defaultdict

groups = defaultdict(list)

for name in ["Ana", "Ben", "Alex"]:
    groups[name[0]].append(name)

print(dict(groups))   # {'A': ['Ana', 'Alex'], 'B': ['Ben']}
```

`defaultdict(list)` creates an empty list the first time a key is used, so the `if` check goes away.

---

### Hash set: no duplicates

A hash set stores each item once, and checks if an item is there directly.

#### Using a set

```python
seen = set()
seen.add("A")
seen.add("B")
seen.add("A")

print("A" in seen)   # True
print(len(seen))     # 2
```

`in` is O(1), and adding a duplicate does nothing.

---

### Dataclass: objects that hold data

A dataclass is a class that mainly stores values.

#### Using a class

```python
class Task:
    def __init__(self, id, priority):
        self.id = id
        self.priority = priority
        self.tags = []

task = Task("T1", 5)
print(task)   # <__main__.Task object at 0x...>
```

#### Using `@dataclass` (preferred)

```python
from dataclasses import dataclass, field

@dataclass
class Task:
    id: str
    priority: int
    tags: list = field(default_factory=list)

task = Task("T1", 5)
print(task)   # Task(id='T1', priority=5, tags=[])
```

`@dataclass` writes `__init__` (the constructor), `__repr__` (a readable print) and `__eq__` (`==` compares values) for you.

## Exercises

```quiz
? A robot retraces its path, going back to the **most recent** waypoint first. Which structure fits?
* A `list` with `append()` and `pop()`
- A `deque` with `popleft()`
- A `heapq`
- A `set`
> Last in, first out is a stack. A list's `append()` and `pop()` are both O(1) at the end.

? What does this print?
~~~
tasks = ["a", "b", "c"]
tasks.pop()
print(tasks)
~~~
- `['b', 'c']`
* `['a', 'b']`
- `['a', 'c']`
- `'c'`
> `pop()` with no argument removes the **last** item. Use `pop(0)` or a `deque` for the first.

? Charging requests must be served in the order they arrive. Which structure fits?
- A `list` with `append()` and `pop()`
* A `deque` with `append()` and `popleft()`
- A `heapq`
- A `set`
> First in, first out is a queue. `deque` adds and removes at both ends in O(1).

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

? You always need the task with the **highest** priority next. Which is correct?
- `heapq.heappush(heap, priority)`
* `heapq.heappush(heap, -priority)`
- `heapq.heappush(heap, priority)` then `heap[-1]`
- Sort the list every time with `sort()`
> `heapq` is a min-heap. Negating the priority makes the highest come out first.

? What does this print?
~~~
heap = []
heapq.heappush(heap, (-5, "T1"))
heapq.heappush(heap, (-9, "T2"))
heapq.heappush(heap, (-1, "T3"))
print(heapq.heappop(heap)[1])
~~~
- `T1`
* `T2`
- `T3`
- `(-9, 'T2')`
> `-9` is the smallest value, so `T2` (priority 9) comes out first. `[1]` picks the task from the tuple.

? Why add an `itertools.count()` value to heap entries like `(-priority, next(counter), task)`?
- It makes pushing faster
* Equal priorities come out in insertion order, and the task objects are never compared
- `heapq` requires exactly three values
- It turns the min-heap into a max-heap
> Tuples compare left to right. A unique counter breaks ties before Python ever tries `task < task`.

? What is the time complexity of `heappush` and `heappop`?
- O(1)
* O(log n)
- O(n)
- O(n log n)
> Each push or pop only moves one item along a single path of the heap. Re-sorting a list every time would be O(n log n).

? What does this print?
~~~
heap = []
for p in [5, 1, 3]:
    heapq.heappush(heap, p)
print(heap[0], heap[-1])
~~~
* `1 3`
- `1 5`
- `5 1`
- `1 1`
> Only `heap[0]` is guaranteed to be the smallest. A heap isn't fully sorted, so `heap[-1]` isn't the largest.

? You look up a robot's status by its ID thousands of times. Which structure fits?
* A `dict` like `{"r1": "idle"}`
- A `list` of `(id, status)` tuples
- A `set` of IDs
- A `deque` of statuses
> A dict finds a value by key in O(1). Searching a list of tuples is O(n) every time.

? What does this print?
~~~
robots = {"R1": "idle"}
print(robots.get("R2", "unknown"))
~~~
* `unknown`
- `None`
- `KeyError`
- `idle`
> `get` returns the default when the key is missing, instead of raising `KeyError`.

? Which of these can be a dictionary key?
- `[1, 2]`
- `{"x": 1}`
* `(1, "a")`
- `(1, [2])`
> Keys must be hashable. A tuple is hashable only if everything inside it is.

? What does this print?
~~~
robots = {"r1": "idle"}
print("idle" in robots)
~~~
- `True`
* `False`
- `KeyError`
- `None`
> `in` on a dict checks **keys**, not values. Use `"idle" in robots.values()` to check values.

? You check `if user_id in banned:` inside a loop over 1 million requests. What type should `banned` be?
- `list`, since it keeps order
- `tuple`, since it's immutable
* `set`, since membership is O(1)
- `str`, joined with commas
> `in` on a list scans every item (O(n)); on a set it's a hash lookup (O(1)).

? What does this print?
~~~
seen = set()
for x in ["A", "B", "A"]:
    seen.add(x)
print(len(seen))
~~~
- `3`
* `2`
- `1`
- `TypeError`
> A set stores each item once. Adding `"A"` again does nothing.

? What type is `empty = {}`?
* `dict`
- `set`
- `list`
- `tuple`
> `{}` is an empty dict. Use `set()` for an empty set.

? What is the time complexity of this function, and how do you improve it?
~~~
def has_duplicates(values):
    for i in range(len(values)):
        for j in range(i + 1, len(values)):
            if values[i] == values[j]:
                return True
    return False
~~~
- O(n), it's already optimal
* O(n²); track seen values in a `set` for O(n)
- O(n log n); use `sorted()` for O(n)
- O(n²); it can't be improved
> The nested loops compare every pair. `in` on a set is O(1), so one pass is O(n). Shortest version: `len(set(values)) < len(values)`.

? What does this print?
~~~
from collections import defaultdict
groups = defaultdict(list)
groups["a"].append(1)
print(groups["b"])
~~~
- `KeyError`
- `None`
* `[]`
- `[1]`
> A missing key gets a fresh empty list instead of an error.

? What does this print?
~~~
from collections import defaultdict
groups = defaultdict(list)
if groups["b"]:
    print("found")
print(len(groups))
~~~
- `0`
* `1`
- `found` then `1`
- `KeyError`
> Just reading a missing key creates it. Use `"b" in groups` to check without adding it.

? With `@dataclass` on `Task`, what does `Task("T1", 5) == Task("T1", 5)` return?
* `True`
- `False`
- `TypeError`
- It depends on memory addresses
> `@dataclass` writes `__eq__`, so `==` compares the field values. A plain class would return `False`.

? Why use `field(default_factory=list)` in a dataclass?
- It makes the field required
- It sorts the list automatically
* Each instance gets its own new list instead of sharing one
- Dataclasses can't contain lists otherwise
> A plain `= []` default would be one list shared by every instance (dataclasses actually refuse it with a `ValueError`).
```

```drill
@@ title Code exercises
title: Top scores
kind: build
time: 5 min
@@ prompt
Return the `n` highest scores, highest first, **without changing** the original list.
@@ starter
def top_scores(scores, n):
    pass


scores = [40, 90, 70, 100]
print(top_scores(scores, 2))   # [100, 90]
print(scores)                  # [40, 90, 70, 100]
@@ tests
def test_highest_first():
    assert top_scores([40, 90, 70, 100], 2) == [100, 90]

def test_original_list_unchanged():
    scores = [40, 90, 70, 100]
    top_scores(scores, 2)
    assert scores == [40, 90, 70, 100]

def test_n_larger_than_list():
    assert top_scores([1, 3], 5) == [3, 1]

def test_empty():
    assert top_scores([], 3) == []
@@ solution
def top_scores(scores, n):
    return sorted(scores, reverse=True)[:n]


scores = [40, 90, 70, 100]
print(top_scores(scores, 2))
print(scores)
@@ hint
`sorted(..., reverse=True)` gives a new list, highest first. Then slice the first `n`.
@@@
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
@@@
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
@@@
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
@@@
title: Balanced brackets
kind: build
time: 10 min
@@ prompt
Return `True` if every bracket in the string is closed in the right order. Brackets are `()`, `[]` and `{}`; ignore any other characters.
@@ starter
def is_balanced(text):
    pass


print(is_balanced("move(a[0], {x: 1})"))   # True
print(is_balanced("(]"))                   # False
@@ tests
def test_balanced():
    assert is_balanced("move(a[0], {x: 1})") is True

def test_wrong_order():
    assert is_balanced("([)]") is False

def test_mismatched_pair():
    assert is_balanced("(]") is False

def test_unclosed():
    assert is_balanced("((") is False

def test_extra_closing():
    assert is_balanced("())") is False

def test_empty():
    assert is_balanced("") is True
@@ solution
def is_balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack


print(is_balanced("move(a[0], {x: 1})"))
print(is_balanced("(]"))
@@ hint
Push every opening bracket onto a stack. On a closing bracket, `pop()` and check it matches. At the end, the stack must be empty.
@@@
title: Round-robin robots
kind: build
time: 8 min
@@ prompt
Robots take turns at one charger. `jobs` is a list of `(robot_id, steps)`. On each turn, the robot at the front does **one** step. If it still has steps left, it goes to the **back** of the queue. Return the robot IDs in the order they **finish**.

`[("A", 2), ("B", 1), ("C", 3)]` → turns A, B, C, A, C, C → finish order `["B", "A", "C"]`.
@@ starter
from collections import deque


def finish_order(jobs):
    pass


print(finish_order([("A", 2), ("B", 1), ("C", 3)]))   # ['B', 'A', 'C']
@@ tests
def test_example():
    assert finish_order([("A", 2), ("B", 1), ("C", 3)]) == ["B", "A", "C"]

def test_single_robot():
    assert finish_order([("A", 4)]) == ["A"]

def test_all_one_step_keeps_order():
    assert finish_order([("A", 1), ("B", 1), ("C", 1)]) == ["A", "B", "C"]

def test_empty():
    assert finish_order([]) == []

def test_input_is_not_modified():
    jobs = [("A", 2), ("B", 1)]
    finish_order(jobs)
    assert jobs == [("A", 2), ("B", 1)]
@@ solution
from collections import deque


def finish_order(jobs):
    queue = deque(jobs)
    finished = []
    while queue:
        robot, steps = queue.popleft()
        if steps > 1:
            queue.append((robot, steps - 1))
        else:
            finished.append(robot)
    return finished


print(finish_order([("A", 2), ("B", 1), ("C", 3)]))
@@ hint
Put the jobs in a `deque`. Loop while it isn't empty: `popleft()` a job, then either `append` it back with one fewer step, or record it as finished.
@@@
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
@@@
title: Robot dataclass
kind: build
time: 5 min
@@ prompt
Write a `Robot` dataclass with:

- `id` (required)
- `battery`, defaulting to `100`
- `tasks`, defaulting to an empty list that is **not shared** between robots
@@ starter
from dataclasses import dataclass, field


class Robot:
    pass


r = Robot("R1")
print(r)   # Robot(id='R1', battery=100, tasks=[])
@@ tests
def test_defaults():
    r = Robot("R1")
    assert (r.id, r.battery, r.tasks) == ("R1", 100, [])

def test_repr():
    assert repr(Robot("R1", 50)) == "Robot(id='R1', battery=50, tasks=[])"

def test_equality():
    assert Robot("R1") == Robot("R1")

def test_tasks_not_shared():
    a, b = Robot("A"), Robot("B")
    a.tasks.append("T1")
    assert b.tasks == []
@@ solution
from dataclasses import dataclass, field


@dataclass
class Robot:
    id: str
    battery: int = 100
    tasks: list = field(default_factory=list)


r = Robot("R1")
print(r)
@@@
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
