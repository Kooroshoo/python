"""Runs learner code and hidden tests. Loaded by py-worker.js (Pyodide) and tools/validate.py."""
import ast
import contextlib
import io
import json
import linecache
import traceback

USER_FILE = "<your code>"
TEST_FILE = "<tests>"
MAX_OUTPUT = 20000


class _Raises:
    def __init__(self, exc):
        self.exc = exc
        self.value = None

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        if exc_type is None:
            raise AssertionError(f"expected {self.exc.__name__} to be raised")
        if issubclass(exc_type, self.exc):
            self.value = exc
            return True
        return False


def raises(exc):
    """Test helper: `with raises(ValueError): ...`"""
    return _Raises(exc)


def _register(filename, source):
    # Lets tracebacks show the offending source line for exec'd code.
    linecache.cache[filename] = (len(source), None, source.splitlines(True), filename)


def _frames(tb, filename):
    return [f for f in traceback.extract_tb(tb) if f.filename == filename]


def _format_error(e):
    if isinstance(e, SyntaxError) and e.filename in (USER_FILE, TEST_FILE):
        where = "your code" if e.filename == USER_FILE else "tests"
        text = (e.text or "").strip()
        return f"SyntaxError ({where}, line {e.lineno}): {e.msg}" + (f"\n    {text}" if text else "")
    msg = f"{type(e).__name__}: {e}" if str(e) else type(e).__name__
    frames = _frames(e.__traceback__, USER_FILE)
    if not frames:
        return msg
    lines = ["Traceback (your code):"]
    for f in frames[-4:]:
        lines.append(f"  line {f.lineno}, in {f.name}")
        if f.line:
            lines.append(f"    {f.line.strip()}")
    lines.append(msg)
    return "\n".join(lines)


def _short(value, limit=300):
    text = repr(value)
    return text if len(text) <= limit else text[:limit] + "…"


def _explain_assert(tb, line):
    """For a failed `assert a == b` / `assert a is b`, re-evaluate both sides to show expected vs got."""
    frame = None
    while tb:
        if tb.tb_frame.f_code.co_filename == TEST_FILE:
            frame = tb.tb_frame
        tb = tb.tb_next
    try:
        node = ast.parse(line).body[0]
    except SyntaxError:
        return None
    if frame is None or not isinstance(node, ast.Assert) or not isinstance(node.test, ast.Compare):
        return None
    test = node.test
    if len(test.ops) != 1 or not isinstance(test.ops[0], (ast.Eq, ast.Is)):
        return None
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            got, expected = (
                eval(compile(ast.Expression(expr), "<check>", "eval"), frame.f_globals, frame.f_locals)
                for expr in (test.left, test.comparators[0])
            )
            return f"expected {_short(expected)}, got {_short(got)}"
    except Exception:  # noqa: BLE001 - best effort only
        return None


def _run_tests(ns, tests, output):
    _register(TEST_FILE, tests)
    tns = dict(ns)
    tns["OUTPUT"] = output
    tns["raises"] = raises
    try:
        exec(compile(tests, TEST_FILE, "exec"), tns)
    except BaseException as e:  # noqa: BLE001 - report anything to the learner
        return [{"name": "test setup", "passed": False, "message": _format_error(e)}]

    funcs = [
        v for k, v in tns.items()
        if k.startswith("test_") and callable(v)
        and getattr(getattr(v, "__code__", None), "co_filename", None) == TEST_FILE
    ]
    results = []
    for fn in funcs:
        name = (fn.__doc__ or fn.__name__[5:].replace("_", " ")).strip()
        try:
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                fn()
            results.append({"name": name, "passed": True, "message": ""})
        except BaseException as e:  # noqa: BLE001
            test_frames = _frames(e.__traceback__, TEST_FILE)
            check = test_frames[-1].line.strip() if test_frames and test_frames[-1].line else ""
            if isinstance(e, AssertionError) and not _frames(e.__traceback__, USER_FILE):
                message = str(e) or (check and _explain_assert(e.__traceback__, check)) or "assertion failed"
            else:
                message = _format_error(e)
            if check:
                message += f"\n  check: {check}"
            results.append({"name": name, "passed": False, "message": message})
    return results


def run(code, tests=None):
    _register(USER_FILE, code)
    ns = {"__name__": "__main__"}
    buf = io.StringIO()
    error = None
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            exec(compile(code, USER_FILE, "exec"), ns)
        except SystemExit:
            pass
        except BaseException as e:  # noqa: BLE001
            error = _format_error(e)
    output = buf.getvalue()
    result = {"stdout": output[:MAX_OUTPUT], "error": error, "tests": None}
    if tests is not None and error is None:
        result["tests"] = _run_tests(ns, tests, output)
    return json.dumps(result)
