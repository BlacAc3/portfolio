"""Builds one object, or all: python design/models/build.py gate [out folder]. Then compress with squeeze.mjs."""
import importlib
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
name, out = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, "out")
part = importlib.import_module(name)
settings = dict(part.SETTINGS)
if os.environ.get("DRAFT"):  # a quick look, with rough shading
    settings.update(size=1024, samples=8)
part.make().build(out, **settings)
