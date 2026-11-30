# Data structures

The right data structure is often most of the solution.

## Overview

| Structure | Use for | Fast | Slow |
|---|---|---|---|
| `list` | Ordered items | O(1) `l[i]`, `append`, `pop()` | O(n) `in`, `pop(0)`, `insert(0, x)` |
| `set` | Unique items | O(1) `add`, `remove`, `in` | — |
| `dict` | Lookup by key | O(1) `d[k]`, `d[k] = v`, `in` | — |
| `deque` | Queue | O(1) `append`, `popleft` | O(n) `in` |
| `heapq` | Priority queue | O(log n) `heappush`, `heappop` | O(n) `in` |
| `dataclass` | Data objects | — | — |

**Not needed:** linked lists, trees and graphs. They're LeetCode-style topics, outside this interview's scope.

## Built-in

### list

An ordered, mutable sequence. The default choice for a collection of items.

Create a list, add to the end, remove from the end, and read by index:

```python
nums = [1, 2, 3]

nums.append(4)    # [1, 2, 3, 4]
nums.pop()        # [1, 2, 3]

print(nums[0])    # 1
print(nums[-1])   # 3
```

- **O(1):** `append`, `pop`, `nums[i]`

Insert or remove at the front, and search for a value:

```python
nums = [1, 2, 3]

nums.insert(0, 0)   # [0, 1, 2, 3]
nums.pop(0)         # [1, 2, 3]

print(2 in nums)    # True
```

- **O(n):** `insert`, `pop(0)`, `x in nums`

Lists can hold any type, such as strings:

```python
names = ["ana", "ben"]

names.append("cy")   # ['ana', 'ben', 'cy']

print(names[-1])     # cy
print(len(names))    # 3
```

Other common operations:

```python
nums = [3, 1, 2]

print(nums[0:2])      # [3, 1]
print(nums[::-1])     # [2, 1, 3]
print(max(nums))      # 3
print(sum(nums))      # 6
```

- `nums[a:b]` slices, `nums[::-1]` reverses.
- `len`, `max`, `min` and `sum` work on any list.

Sort with `sorted()`, which returns a new list. `sort()` changes the list in place and returns `None`:

```python
nums = [3, 1, 2]

print(sorted(nums))   # [1, 2, 3]
print(nums.sort())    # None
print(nums)           # [1, 2, 3]
```

- **O(n log n):** `sorted`, `sort`

A **tuple** is an immutable list. Use it for fixed records:

```python
point = (3, 4)
x, y = point

print(x, y)   # 3 4
```

```quiz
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
```

```exercise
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
```

### set

An unordered collection of unique items, with constant-time membership checks.

```python
nums = {1, 2, 3}

nums.add(3)        # {1, 2, 3}, already there
nums.add(4)        # {1, 2, 3, 4}
nums.remove(1)     # {2, 3, 4}

print(2 in nums)   # True
```

- **O(1):** `add`, `remove`, `x in nums`
- No order, so no indexing.
- `a & b` in both, `a | b` in either, `a - b` only in `a`.

**Most common optimisation in interviews:** replace `x in some_list` inside a loop with `x in some_set`. That turns O(n²) into O(n).

```quiz
? You check `if user_id in banned:` inside a loop over 1 million requests. What type should `banned` be?
- `list`, since it keeps order
- `tuple`, since it's immutable
* `set`, since membership is O(1)
- `str`, joined with commas
> `in` on a list scans every item (O(n)); on a set it's a hash lookup (O(1)).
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

### dict

A mapping from keys to values, with constant-time lookup. The most used structure in interviews.

```python
ages = {"ana": 30, "ben": 25}

ages["cy"] = 40         # {'ana': 30, 'ben': 25, 'cy': 40}
del ages["ben"]         # {'ana': 30, 'cy': 40}

print(ages["ana"])      # 30
print(ages.get("zoe"))  # None
print("cy" in ages)     # True
```

- **O(1):** add, remove, lookup, `key in d`
- `d[key]` raises `KeyError` if missing. `d.get(key)` returns `None`.
- Keys must be immutable: strings, numbers and tuples work, lists don't.

Two shortcuts from `collections` save the most common boilerplate:

```python
from collections import Counter, defaultdict

counts = Counter("banana")       # {'a': 3, 'n': 2, 'b': 1}
print(counts.most_common(1))     # [('a', 3)]

groups = defaultdict(list)
groups["even"].append(2)         # no KeyError
print(dict(groups))              # {'even': [2]}
```

- `Counter` counts items. `most_common(k)` returns the top `k`.
- `defaultdict(list)` creates an empty list for a missing key.

```quiz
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

## Standard library

### deque

A double-ended queue, with constant-time adds and removes at both ends. The standard choice for first-in, first-out queues.

```python
from collections import deque

queue = deque([1, 2, 3])

queue.append(4)          # deque([1, 2, 3, 4])
queue.popleft()          # deque([2, 3, 4])

print(queue[0])          # 2
```

- **O(1):** `append`, `appendleft`, `pop`, `popleft`
- **O(n):** `x in queue`
- `list.pop()` removes the last item (a stack). `popleft()` removes the first (a queue).

```quiz
? Why is `deque.popleft()` preferred over `list.pop(0)` for a queue?
- `deque` keeps items sorted
* `popleft()` is O(1); `pop(0)` is O(n) because every element shifts
- `list.pop(0)` raises an error on large lists
- `deque` uses less memory per item
> Removing from the front of a list moves every remaining element one slot left.
```

```exercise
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
```

### heapq

A min-heap: the smallest item is always first. Use it when you repeatedly need the next most urgent item.

```python
import heapq

heap = []
heapq.heappush(heap, 3)
heapq.heappush(heap, 1)
heapq.heappush(heap, 2)

print(heap[0])               # 1, peek at the smallest
print(heapq.heappop(heap))   # 1
print(heapq.heappop(heap))   # 2
```

- **O(1):** `heap[0]`
- **O(log n):** `heappush`, `heappop`
- Highest first: push `-priority`. Stable ties: push `(-priority, counter, item)`.

```quiz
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

### dataclass

A class for holding data. Python generates `__init__`, `__repr__` and `__eq__` for you.

```python
from dataclasses import dataclass, field

@dataclass
class Task:
    id: str
    priority: int = 1
    tags: list = field(default_factory=list)

task = Task("T1", 5)

print(task)                    # Task(id='T1', priority=5, tags=[])
print(task == Task("T1", 5))   # True
```

- Simple defaults work as usual: `priority: int = 1`.
- List defaults need `field(default_factory=list)`, never `= []`.

```quiz
? Why use `field(default_factory=list)` in a dataclass?
- It makes the field required
- It sorts the list automatically
* Each instance gets its own new list instead of sharing one
- Dataclasses can't contain lists otherwise
> A plain `= []` default would be one list shared by every instance (dataclasses actually refuse it with a `ValueError`).
```

```exercise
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
```

## Exercises

Test what you learned today. Answer without scrolling up.

```quiz
? You need to check `if order_id in processed` for 100,000 orders. What should `processed` be?
- `list`
- `tuple`
* `set`
- `deque`
> Membership in a set is O(1). In a list or deque it's O(n), so the loop becomes O(n?).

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

? Robots should be served in the order they arrive. Which structure?
- `list` with `pop(0)`
* `deque` with `popleft()`
- `set`
- `heapq`
> First in, first out is a queue. `deque.popleft()` is O(1); `list.pop(0)` is O(n).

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

? You always need the task with the **highest** priority next. Which is correct?
- `heapq.heappush(heap, priority)`
* `heapq.heappush(heap, -priority)`
- `heapq.heappush(heap, priority)` then `heap[-1]`
- Sort the list every time with `sort()`
> `heapq` is a min-heap. Negating the priority makes the highest come out first.

? Which line counts how often each word appears in `words`?
- `set(words)`
- `dict(words)`
* `Counter(words)`
- `sorted(words)`
> `Counter` builds `{word: count}` in one pass.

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

? Which dataclass field is correct for a list of tags?
- `tags: list = []`
- `tags: list = None`
* `tags: list = field(default_factory=list)`
- `tags = list`
> A plain `= []` would be shared by every instance, so dataclasses reject it. `default_factory` creates a new list each time.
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

- `list` is fast at the end, slow at the front and slow to search.
- `set` and `dict` give O(1) add, remove and search.
- `deque` for queues, `heapq` (with `-priority`) for "most urgent first".
- `Counter` for counting, `defaultdict(list)` for grouping.
- `dataclass` for data objects, with `field(default_factory=list)` for list defaults.
