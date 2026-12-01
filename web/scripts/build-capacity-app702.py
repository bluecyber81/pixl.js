#!/usr/bin/env python3
"""Build/reproduce the separate App702 profile with the pinned WASI SDK 34."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess

HERE=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sdk",type=Path,required=True)
    parser.add_argument("--source",type=Path,default=HERE.parent/"third-party/packed-simulator-app702")
    parser.add_argument("--output",type=Path,required=True)
    parser.add_argument("--qualify-new",action="store_true",help="Initialize this new profile's output hash, never a historical profile")
    args=parser.parse_args();source=args.source.resolve();out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
    binding=json.loads((source/"SOURCE_BINDING.json").read_text());identity=json.loads((source/"ENGINE_IDENTITY.json").read_text())
    assert binding["profile"]=="lcd-app702" and binding["applicationCounter"]==702
    assert binding["engineSha256"]==identity["engineSha256"]
    assert hashlib.sha256(json.dumps(identity["manifest"],sort_keys=True,separators=(",",":")).encode()).hexdigest()==binding["engineSha256"]
    assert all(sha(source/name)==value for name,value in binding["sourceFiles"].items()),"source binding changed"
    for name,value in identity["manifest"]["files"].items():assert binding["sourceFiles"][("core/" if name.startswith("packed_") else "littlefs/")+name]==value
    compiler=args.sdk.resolve()/"bin/clang";linker=args.sdk.resolve()/"bin/wasm-ld";pin=binding["toolchain"]
    assert sha(compiler)==pin["clangSha256"] and sha(linker)==pin["linkerSha256"],"unqualified toolchain"
    assert subprocess.check_output([compiler,"--version"],text=True).splitlines()[0]==binding["compiler"]
    assert subprocess.check_output([linker,"--version"],text=True).strip()==pin["linkerVersion"]
    target=out/"lfs-capacity-app702.wasm"
    cmd=[str(compiler),"--no-default-config","--target=wasm32","-O2","-g0","-nostdlib","-ffreestanding","-fno-builtin",
         *("-D"+name for name in binding["defines"]),*("-I"+str(source/name) for name in ("sim/freestanding","core","littlefs","sim")),
         *(str(source/name) for name in ("sim/capacity_simulator.c","sim/minilib.c","core/packed_fs.c","littlefs/lfs.c","littlefs/lfs_util.c")),
         "-Wl,--no-entry","-Wl,--export-memory","-Wl,-z,stack-size=1048576","-Wl,--initial-memory=8388608","-Wl,--max-memory=8388608",
         *("-Wl,--export="+name for name in binding["exports"]),"-o",str(target)]
    run=subprocess.run(cmd,capture_output=True,text=True,timeout=120)
    (out/"build.log").write_text(run.stdout+run.stderr);assert run.returncode==0,run.stderr
    digest=sha(target)
    if args.qualify_new:
        assert binding["wasmSha256"] is None,"profile already qualified; reproduce instead"
        binding["wasmSha256"]=digest;(source/"SOURCE_BINDING.json").write_text(json.dumps(binding,indent=2)+"\n")
    else:assert digest==binding["wasmSha256"],"different compiler output"
    assert all(sha(source/name)==value for name,value in binding["sourceFiles"].items()),"sources changed while building"
    report=dict(schema=1,profile="lcd-app702",engineSha256=binding["engineSha256"],wasmSha256=digest,bytes=target.stat().st_size,
                compiler=binding["compiler"],toolchain=pin,command=cmd,sourceFiles=binding["sourceFiles"],output=str(target),
                reproduced=not args.qualify_new,deviceAccess=False)
    (out/"REPRODUCIBLE_WASM.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps({key:report[key] for key in ("engineSha256","wasmSha256","bytes","reproduced")}))


if __name__=="__main__":main()
