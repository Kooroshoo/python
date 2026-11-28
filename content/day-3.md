# Design patterns

Interviewers rarely say "implement the Observer pattern". They say *"how would you make this extensible?"*, *"how would you test this?"* or *"what if we add a new robot type?"*. Patterns are your vocabulary for those answers. Learn **the problem each one solves**, then the shortest Pythonic way to write it.

## Today at a glance

| Pattern | Problem it solves | Category | Priority |
|---|---|---|---|
| Strategy | Swap algorithms without `if/elif` chains | Behavioural | **Must know** |
| Factory | Centralise "which class do I create?" | Creational | **Must know** |
| Dependency injection | Pass collaborators in so code is testable | Principle | **Must know** |
| Decorator | Add behaviour (logging, retry, caching) around a function | Structural | **Must know** |
| Observer | Notify many listeners when something happens | Behavioural | **Must know** |
| State machine | Allow only valid status transitions | Behavioural | Know |
| Adapter | Make an incompatible interface fit yours | Structural | Know |
| Singleton | One shared instance, and why to avoid it | Creational | Know |
| Command, Facade, Builder | Action as object · simple front door · step-by-step construction | Mixed | Recognise |

**Python note:** functions are objects, so many patterns shrink to "pass a function" or "use a dict". Show the simple version first, then the class version if asked.

## Must-know patterns

### Strategy: interchangeable behaviour

**Problem:** a method keeps growing an `if mode == ...` branch for each new variant.

```python
def pick_robot(robots, task, mode):
    if mode == "nearest":
        ...
    elif mode == "battery":
        ...
    # every new rule edits this function
```

**Solution:** each rule is its own function (or class), and the caller passes the one it wants.

```python
import math

def nearest(robots, task):
    return min(robots, key=lambda r: math.dist(r["pos"], task["pos"]))

def most_battery(robots, task):
    return max(robots, key=lambda r: r["battery"])

class Dispatcher:
    def __init__(self, strategy=nearest):
        self.strategy = strategy            # any callable(robots, task)

    def assign(self, robots, task):
        return self.strategy(robots, task)["id"]

robots = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]
task = {"pos": (1, 1)}

print(Dispatcher(nearest).assign(robots, task))        # R1
print(Dispatcher(most_battery).assign(robots, task))   # R2
```

**Say in the interview:** "Adding a new rule means adding a function. `Dispatcher` never changes. That's the open/closed principle."

### Factory: centralise object creation

**Problem:** `if kind == "forklift": Forklift() elif ...` is copied wherever robots are created.

**Solution:** one place maps names to classes. A dict is the Pythonic factory.

```python
class Forklift:
    speed = 1.5

class Drone:
    speed = 5.0

ROBOT_TYPES = {"forklift": Forklift, "drone": Drone}

def create_robot(kind):
    try:
        return ROBOT_TYPES[kind]()
    except KeyError:
        raise ValueError(f"unknown robot type {kind!r}; choose from {sorted(ROBOT_TYPES)}") from None

print(type(create_robot("drone")).__name__)
try:
    create_robot("submarine")
except ValueError as e:
    print(e)
```

**Strategy vs Factory:** Factory decides **which object to create**; Strategy decides **which behaviour to use**. They're often combined: a factory builds the right strategy from a config string.

### Dependency injection: pass collaborators in

**Problem:** a class creates its own database or HTTP client, so you can't test it without the real thing.

```python
class RealDatabase:
    def save(self, record):
        raise RuntimeError("needs a real server")

class TaskService:
    def __init__(self):
        self.db = RealDatabase()       # hard-wired, untestable
```

**Solution:** accept the dependency as a parameter. Production passes the real one, tests pass a fake.

```python
class TaskService:
    def __init__(self, db):
        self.db = db                   # injected

    def create(self, title):
        record = {"title": title.strip()}
        self.db.save(record)
        return record

class FakeDatabase:
    def __init__(self):
        self.saved = []
    def save(self, record):
        self.saved.append(record)

fake = FakeDatabase()
TaskService(fake).create("  pick shelf 4 ")
print(fake.saved)                      # [{'title': 'pick shelf 4'}]
```

### Decorator: wrap behaviour around a function

**Problem:** logging, timing, retries or caching get copy-pasted into many functions.

**Solution:** a function that takes a function and returns a wrapped version. Always use `*args, **kwargs` and `functools.wraps`.

```python
import functools
import time

def timed(func):
    @functools.wraps(func)                  # keeps func.__name__ and docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        print(f"{func.__name__} took {time.perf_counter() - start:.4f}s")
        return result
    return wrapper

@timed
def plan_route(n):
    return sum(i * i for i in range(n))

print(plan_route(100_000))
print(plan_route.__name__)    # plan_route, thanks to wraps
```

A **decorator with arguments** adds one more layer, the most common follow-up question:

```python
import functools

def repeat(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            return [func(*args, **kwargs) for _ in range(times)]
        return wrapper
    return decorator

@repeat(3)
def ping():
    return "pong"

print(ping())   # ['pong', 'pong', 'pong']
```

`functools.lru_cache` and `functools.cache` are built-in caching decorators. Mention them for "how would you speed this up?" questions.

### Observer: notify subscribers

**Problem:** when a task completes, the manager directly calls email, dashboard, metrics... and must change whenever a new listener is added.

**Solution:** listeners subscribe; the subject just loops over them.

```python
class TaskManager:
    def __init__(self):
        self._listeners = []

    def subscribe(self, listener):
        self._listeners.append(listener)

    def complete(self, task_id):
        for listener in self._listeners:
            listener(task_id)

manager = TaskManager()
manager.subscribe(lambda t: print("email: done", t))
manager.subscribe(lambda t: print("dashboard: done", t))
manager.complete("T7")
```

## Good-to-know patterns

### State machine: only valid transitions

Orders, robots and payments move through states. A transition table makes illegal moves impossible and is easy to read and extend.

```python
from enum import Enum

class State(Enum):
    IDLE = "idle"
    MOVING = "moving"
    WORKING = "working"
    ERROR = "error"

ALLOWED = {
    State.IDLE: {State.MOVING},
    State.MOVING: {State.WORKING, State.ERROR},
    State.WORKING: {State.IDLE, State.ERROR},
    State.ERROR: {State.IDLE},
}

class Robot:
    def __init__(self):
        self.state = State.IDLE

    def go(self, new_state):
        if new_state not in ALLOWED[self.state]:
            raise ValueError(f"{self.state.value} -> {new_state.value} not allowed")
        self.state = new_state

r = Robot()
r.go(State.MOVING)
try:
    r.go(State.IDLE)
except ValueError as e:
    print(e)
```

The full "State pattern" puts each state's behaviour in its own class. Know the name, but a transition table is usually what interviewers want.

### Adapter: make interfaces fit

Your code expects `pay(amount)`, and a vendor SDK offers `charge_cents(cents)`. Wrap it, don't rewrite your callers.

```python
class VendorSDK:
    def charge_cents(self, cents):
        return f"charged {cents} cents"

class PaymentAdapter:
    def __init__(self, sdk):
        self.sdk = sdk

    def pay(self, amount):
        return self.sdk.charge_cents(round(amount * 100))

print(PaymentAdapter(VendorSDK()).pay(12.5))
```

### Singleton, and why to avoid it

One shared instance (config, connection pool). In Python a **module-level object** already behaves like a singleton, since modules are imported once. Know the class version for interviews, and mention the downside: hidden global state makes testing harder. Dependency injection is usually better.

```python
class Config:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

print(Config() is Config())   # True
```

### Command, Facade and Builder in one minute

| Pattern | One line | Python shape |
|---|---|---|
| Command | Wrap an action as an object so it can be queued, logged or undone | Object with `execute()` (and `undo()`), or a list of callables |
| Facade | One simple method hides several subsystems | `OrderFacade.place_order()` calls inventory, payment, shipping |
| Builder | Construct a complex object step by step | Chained setters returning `self`. Usually keyword args or a dataclass is enough |

```python
class MoveCommand:
    def __init__(self, robot, dx):
        self.robot, self.dx = robot, dx
    def execute(self):
        self.robot["x"] += self.dx
    def undo(self):
        self.robot["x"] -= self.dx

robot = {"x": 0}
history = []
for cmd in [MoveCommand(robot, 5), MoveCommand(robot, 3)]:
    cmd.execute()
    history.append(cmd)
history.pop().undo()
print(robot)   # {'x': 5}
```

## Exercises

```quiz
? New pricing rules (weekend, bulk, VIP) keep being added to a giant `if/elif` in `calculate_price()`. Best fit?
* Strategy
- Singleton
- Adapter
- Builder
> Each rule becomes its own function or class, passed into the calculator.

? Your service creates `PostgresClient()` inside `__init__`, so unit tests need a real database. What fixes this?
- Make the client a Singleton
* Dependency injection: accept the client as a constructor argument
- Use the Observer pattern
- Add a decorator
> Injecting the dependency lets tests pass a fake.

? Why use `functools.wraps` in a decorator?
- It makes the wrapper faster
- It's required for `*args` to work
* It copies the wrapped function's `__name__`, docstring and metadata to the wrapper
- It caches results
> Without it, every decorated function would be named `wrapper`, which breaks logging, debugging and some frameworks.

? A dashboard, an emailer and a metrics collector all need to react when a task completes. Best fit?
- Factory
* Observer
- Adapter
- Command
> The task manager keeps a list of subscribers and notifies them without knowing what they are.

? A third-party library exposes `send_sms(number, text)` but your code calls `notifier.notify(user, message)`. Best fit?
- Strategy
- Facade
* Adapter
- Decorator
> An adapter translates one interface into the one your code expects.

? Main difference between Factory and Strategy?
* Factory chooses which object to create; Strategy chooses which behaviour to run
- Factory is behavioural; Strategy is creational
- Strategy needs inheritance; Factory doesn't
- They're the same pattern with different names
> They're often combined: a factory turns a config string into a strategy object.

? What's the main criticism of the Singleton pattern?
- It uses too much memory
* It's hidden global state, which makes testing and reasoning harder
- It can't be implemented in Python
- It prevents inheritance
> Prefer creating one instance and passing it where needed (dependency injection).

? An order may go `pending → paid → shipped`, but never `pending → shipped`. Simplest robust design?
- A boolean flag per state
* A transition table (dict of state → allowed next states) checked in one method
- A Singleton order manager
- A decorator on every method
> One table, one check: easy to read, test and extend.
```

```exercise
title: Retry decorator with arguments
kind: build
time: 15 min
@@ prompt
Write `retry(times)`, a decorator **factory**:

- Call the wrapped function up to `times` times in total.
- Return the first successful result.
- If every attempt raises, re-raise the **last** exception.
- Keep the original function's `__name__` (use `functools.wraps`) and pass through any `*args, **kwargs`.
@@ starter
import functools


def retry(times):
    pass


attempts = 0

@retry(3)
def flaky_scan(shelf):
    global attempts
    attempts += 1
    if attempts < 3:
        raise ConnectionError("scanner timeout")
    return f"scanned {shelf}"

print(flaky_scan("A4"), "after", attempts, "attempts")
@@ tests
def make_flaky(fail_times, exc=ConnectionError):
    calls = []
    def scan(shelf, *, fast=False):
        """Scan a shelf."""
        calls.append(shelf)
        if len(calls) <= fail_times:
            raise exc("boom")
        return (shelf, fast)
    return scan, calls

def test_returns_after_transient_failures():
    scan, calls = make_flaky(2)
    assert retry(3)(scan)("A1", fast=True) == ("A1", True)
    assert len(calls) == 3

def test_does_not_retry_after_success():
    scan, calls = make_flaky(0)
    retry(5)(scan)("A1")
    assert len(calls) == 1

def test_reraises_last_exception_after_all_attempts():
    scan, calls = make_flaky(10, ValueError)
    with raises(ValueError):
        retry(3)(scan)("A1")
    assert len(calls) == 3

def test_keeps_function_metadata():
    scan, _ = make_flaky(0)
    wrapped = retry(2)(scan)
    assert wrapped.__name__ == "scan" and wrapped.__doc__ == "Scan a shelf."
@@ solution
import functools


def retry(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            last_error = None
            for _ in range(times):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    last_error = e
            raise last_error
        return wrapper
    return decorator


attempts = 0

@retry(3)
def flaky_scan(shelf):
    global attempts
    attempts += 1
    if attempts < 3:
        raise ConnectionError("scanner timeout")
    return f"scanned {shelf}"

print(flaky_scan("A4"), "after", attempts, "attempts")
@@ hint
Three layers: `retry(times)` returns `decorator(func)`, which returns `wrapper(*args, **kwargs)`. Inside `wrapper`, loop `times` times with `try: return func(...)` and remember the exception in `except`.
```

```exercise
title: Pluggable dispatch strategy
kind: build
time: 12 min
@@ prompt
Robots are dicts like `{"id": "R1", "pos": (0, 0), "battery": 80}`. Implement:

- `nearest(robots, task)`: the robot closest to `task["pos"]` (`math.dist`).
- `most_battery(robots, task)`: the robot with the highest battery.
- `Dispatcher(strategy)` with `assign(robots, task)` returning the chosen robot's **id**, or `None` if `robots` is empty. Add `set_strategy(strategy)` to swap at runtime.

The dispatcher must not contain any `if strategy == ...` logic.
@@ starter
import math


def nearest(robots, task):
    pass


def most_battery(robots, task):
    pass


class Dispatcher:
    pass


robots = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]
d = Dispatcher(nearest)
print(d.assign(robots, {"pos": (1, 1)}))   # R1
@@ tests
ROBOTS = [
    {"id": "R1", "pos": (0, 0), "battery": 30},
    {"id": "R2", "pos": (9, 9), "battery": 95},
    {"id": "R3", "pos": (4, 4), "battery": 60},
]

def test_nearest():
    assert nearest(ROBOTS, {"pos": (5, 5)})["id"] == "R3"

def test_most_battery():
    assert most_battery(ROBOTS, {"pos": (0, 0)})["id"] == "R2"

def test_dispatcher_uses_given_strategy():
    assert Dispatcher(nearest).assign(ROBOTS, {"pos": (1, 1)}) == "R1"

def test_strategy_can_be_swapped():
    d = Dispatcher(nearest)
    d.set_strategy(most_battery)
    assert d.assign(ROBOTS, {"pos": (1, 1)}) == "R2"

def test_accepts_any_callable():
    d = Dispatcher(lambda robots, task: robots[-1])
    assert d.assign(ROBOTS, {"pos": (0, 0)}) == "R3"

def test_no_robots_returns_none():
    assert Dispatcher(nearest).assign([], {"pos": (0, 0)}) is None
@@ solution
import math


def nearest(robots, task):
    return min(robots, key=lambda r: math.dist(r["pos"], task["pos"]))


def most_battery(robots, task):
    return max(robots, key=lambda r: r["battery"])


class Dispatcher:
    def __init__(self, strategy):
        self.strategy = strategy

    def set_strategy(self, strategy):
        self.strategy = strategy

    def assign(self, robots, task):
        if not robots:
            return None
        return self.strategy(robots, task)["id"]


robots = [{"id": "R1", "pos": (0, 0), "battery": 30},
          {"id": "R2", "pos": (9, 9), "battery": 95}]
d = Dispatcher(nearest)
print(d.assign(robots, {"pos": (1, 1)}))
```

```exercise
title: Event bus (Observer)
kind: build
time: 12 min
@@ prompt
Build an `EventBus`:

- `subscribe(event, handler)`: register a callable for an event name.
- `unsubscribe(event, handler)`: remove it. Do nothing if it isn't registered.
- `publish(event, payload)`: call every handler for that event **in subscription order** with `payload`, and return how many handlers were called. Publishing an event nobody listens to returns `0`.
- Separate buses must not share subscribers.
@@ starter
class EventBus:
    pass


bus = EventBus()
bus.subscribe("task_done", lambda p: print("email:", p))
bus.subscribe("task_done", lambda p: print("dashboard:", p))
print(bus.publish("task_done", "T1"))   # prints twice, then 2
@@ tests
def test_publish_calls_handlers_in_order():
    bus, seen = EventBus(), []
    bus.subscribe("done", lambda p: seen.append(("a", p)))
    bus.subscribe("done", lambda p: seen.append(("b", p)))
    assert bus.publish("done", "T1") == 2
    assert seen == [("a", "T1"), ("b", "T1")]

def test_events_are_separate():
    bus, seen = EventBus(), []
    bus.subscribe("done", seen.append)
    bus.publish("failed", "T2")
    assert seen == []

def test_unknown_event_returns_zero():
    assert EventBus().publish("nothing", None) == 0

def test_unsubscribe():
    bus, seen = EventBus(), []
    bus.subscribe("done", seen.append)
    bus.unsubscribe("done", seen.append)
    bus.unsubscribe("done", print)        # not registered: no error
    bus.unsubscribe("never", print)
    assert bus.publish("done", "x") == 0 and seen == []

def test_buses_are_independent():
    a, b = EventBus(), EventBus()
    a.subscribe("done", print)
    assert b.publish("done", "x") == 0
@@ solution
from collections import defaultdict


class EventBus:
    def __init__(self):
        self._handlers = defaultdict(list)

    def subscribe(self, event, handler):
        self._handlers[event].append(handler)

    def unsubscribe(self, event, handler):
        if handler in self._handlers.get(event, []):
            self._handlers[event].remove(handler)

    def publish(self, event, payload):
        handlers = list(self._handlers.get(event, []))
        for handler in handlers:
            handler(payload)
        return len(handlers)


bus = EventBus()
bus.subscribe("task_done", lambda p: print("email:", p))
bus.subscribe("task_done", lambda p: print("dashboard:", p))
print(bus.publish("task_done", "T1"))
```

```exercise
title: Factory with a registration decorator
kind: build
time: 15 min
@@ prompt
Combine two patterns. Write a decorator `register(kind)` that adds a class to the `ROBOT_TYPES` dict under `kind` and returns the class unchanged. Then write `create_robot(kind, **kwargs)`, which builds the registered class with `kwargs`. Unknown kinds raise `ValueError` with a message that **lists the available kinds**.

New robot types can now be added without touching the factory.
@@ starter
ROBOT_TYPES = {}


def register(kind):
    pass


def create_robot(kind, **kwargs):
    pass


@register("forklift")
class Forklift:
    def __init__(self, max_load=500):
        self.max_load = max_load


@register("drone")
class Drone:
    def __init__(self, altitude=10):
        self.altitude = altitude


print(create_robot("drone", altitude=30).altitude)   # 30
@@ tests
def test_classes_are_registered():
    assert ROBOT_TYPES == {"forklift": Forklift, "drone": Drone}

def test_decorator_returns_the_class():
    assert Forklift().max_load == 500

def test_create_passes_kwargs():
    d = create_robot("drone", altitude=30)
    assert isinstance(d, Drone) and d.altitude == 30

def test_unknown_kind_lists_options():
    with raises(ValueError) as err:
        create_robot("submarine")
    message = str(err.value)
    assert "drone" in message and "forklift" in message

def test_new_types_plug_in():
    @register("cart")
    class Cart:
        pass
    assert isinstance(create_robot("cart"), Cart)
@@ solution
ROBOT_TYPES = {}


def register(kind):
    def decorator(cls):
        ROBOT_TYPES[kind] = cls
        return cls
    return decorator


def create_robot(kind, **kwargs):
    if kind not in ROBOT_TYPES:
        raise ValueError(f"unknown robot {kind!r}; available: {', '.join(sorted(ROBOT_TYPES))}")
    return ROBOT_TYPES[kind](**kwargs)


@register("forklift")
class Forklift:
    def __init__(self, max_load=500):
        self.max_load = max_load


@register("drone")
class Drone:
    def __init__(self, altitude=10):
        self.altitude = altitude


print(create_robot("drone", altitude=30).altitude)
@@ hint
A class decorator is just a function that receives the class. `register(kind)` returns that function, which stores `cls` in the dict and returns `cls`.
```

```exercise
title: Order state machine
kind: build
time: 12 min
@@ prompt
An order moves through `pending → paid → shipped → delivered`. It can be `cancelled` from `pending` or `paid` only. Implement `Order` with:

- `state` starting at `"pending"`
- `advance(new_state)`: change state if allowed, otherwise raise `ValueError` and leave the state unchanged
- `history`: the list of states visited, starting with `["pending"]`

Use a transition table, not a chain of `if`s.
@@ starter
TRANSITIONS = {
    # "pending": {...},
}


class Order:
    pass


o = Order()
o.advance("paid")
o.advance("shipped")
print(o.state, o.history)   # shipped ['pending', 'paid', 'shipped']
@@ tests
def test_happy_path():
    o = Order()
    for s in ["paid", "shipped", "delivered"]:
        o.advance(s)
    assert o.state == "delivered"
    assert o.history == ["pending", "paid", "shipped", "delivered"]

def test_cannot_skip_states():
    o = Order()
    with raises(ValueError):
        o.advance("shipped")
    assert o.state == "pending" and o.history == ["pending"]

def test_cancel_allowed_before_shipping():
    o = Order()
    o.advance("paid")
    o.advance("cancelled")
    assert o.state == "cancelled"

def test_cancel_not_allowed_after_shipping():
    o = Order()
    o.advance("paid")
    o.advance("shipped")
    with raises(ValueError):
        o.advance("cancelled")

def test_final_states_have_no_exits():
    o = Order()
    o.advance("cancelled")
    with raises(ValueError):
        o.advance("paid")

def test_orders_have_separate_history():
    a, b = Order(), Order()
    a.advance("paid")
    assert b.history == ["pending"]
@@ solution
TRANSITIONS = {
    "pending": {"paid", "cancelled"},
    "paid": {"shipped", "cancelled"},
    "shipped": {"delivered"},
    "delivered": set(),
    "cancelled": set(),
}


class Order:
    def __init__(self):
        self.state = "pending"
        self.history = ["pending"]

    def advance(self, new_state):
        if new_state not in TRANSITIONS[self.state]:
            raise ValueError(f"cannot go from {self.state} to {new_state}")
        self.state = new_state
        self.history.append(new_state)


o = Order()
o.advance("paid")
o.advance("shipped")
print(o.state, o.history)
```

## Recap

- **Strategy:** pass the behaviour in. **Factory:** one place decides which class to build.
- **Dependency injection:** pass collaborators in, and tests pass fakes.
- **Decorator:** `wrapper(*args, **kwargs)` plus `functools.wraps`; add an outer layer for arguments.
- **Observer:** a list (or dict of lists) of callables to notify.
- **State machine:** a transition table plus one check.
- Always explain the **problem** before naming the pattern.
