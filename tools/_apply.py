p = r"D:\python\content\day-4.md"
t = open(p, "rb").read().decode("utf-8").replace("\r\n", "\n")

MODELS = '''# --- models
from dataclasses import dataclass


@dataclass
class Robot:
    id: str
    pos: tuple
    task: str | None = None


@dataclass
class Task:
    id: str
    priority: int
    location: tuple
'''

RULES_EMPTY = '''

# --- rules
# Empty for now.
'''

RULES = '''

# --- rules
import math


class Rule:
    def pick(self, robots, task):
        pass


class Nearest(Rule):
    def pick(self, robots, task):
        return min(robots, key=lambda r: math.dist(r.pos, task.location))
'''

BASE = '''
    def add_robot(self, robot):
        self.robots[robot.id] = robot
'''

M1 = '''

# --- manager
class TaskManager:
    def __init__(self):
        self.robots = {}
        self.tasks = []
''' + BASE + '''
    def add_task(self, task):
        self.tasks.append(task)

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)
'''

M2 = M1 + '''
    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.tasks:
            return None
        task = self.tasks.pop(0)
        robot = idle[0]
        robot.task = task.id
        return robot.id, task.id
'''

def heap_manager(imports, init_extra, pick_line, init_sig="self"):
    return f'''

# --- manager
{imports}

class TaskManager:
    def __init__({init_sig}):
{init_extra}        self.robots = {{}}
        self.queue = []
        self.counter = itertools.count()
''' + BASE + '''
    def add_task(self, task):
        heapq.heappush(self.queue, (-task.priority, next(self.counter), task))

    def get_robot(self, robot_id):
        return self.robots.get(robot_id)

    def assign_next(self):
        idle = [r for r in self.robots.values() if r.task is None]
        if not idle or not self.queue:
            return None
        _, _, task = heapq.heappop(self.queue)
''' + f'''        robot = {pick_line}
        robot.task = task.id
        return robot.id, task.id
'''

M3 = heap_manager("import heapq\nimport itertools\n", "", "idle[0]")
M4 = heap_manager("import heapq\nimport itertools\nimport math\n", "", "min(idle, key=lambda r: math.dist(r.pos, task.location))")
M5 = heap_manager("import heapq\nimport itertools\n", "        self.rule = rule if rule is not None else Nearest()\n", "self.rule.pick(idle, task)", "self, rule=None")

def stage_main(title):
    i = t.index(f"@@ stage {title}\n")
    j = t.index("@@ main\n", i) + len("@@ main\n")
    return t[j:t.index("\n@@ ", j)]

starter_main = t.split("@@ starter\n", 1)[1].split("# --- main\n", 1)[1].split("\n@@ tests", 1)[0]

sols = {
    "Set up robots and tasks": MODELS + RULES_EMPTY + M1 + "\n\n# --- main\n" + starter_main,
    "Hand out tasks": MODELS + RULES_EMPTY + M2 + "\n\n# --- main\n" + stage_main("Hand out tasks"),
    "Prioritise urgent tasks": MODELS + RULES_EMPTY + M3 + "\n\n# --- main\n" + stage_main("Prioritise urgent tasks"),
    "Send the closest robot": MODELS + RULES_EMPTY + M4 + "\n\n# --- main\n" + stage_main("Send the closest robot"),
    "Make the rule replaceable": MODELS + RULES + M5 + "\n\n# --- main\n" + stage_main("Make the rule replaceable"),
}

titles = ["Set up robots and tasks", "Hand out tasks", "Prioritise urgent tasks",
          "Send the closest robot", "Make the rule replaceable", "Complete tasks"]
for k, title in enumerate(titles[:-1]):
    nxt = f"@@ stage {titles[k + 1]}\n"
    assert t.count(nxt) == 1
    t = t.replace(nxt, "@@ solution\n" + sols[title].strip("\n") + "\n" + nxt)

open(p, "wb").write(t.replace("\n", "\r\n").encode("utf-8"))
print("ok")
