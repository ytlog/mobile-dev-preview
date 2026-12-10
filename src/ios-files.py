import asyncio
import json
import posixpath
import sys

from pymobiledevice3.exceptions import AfcFileNotFoundError
from pymobiledevice3.lockdown import create_using_usbmux
from pymobiledevice3.services.afc import AfcService


async def main():
    action, serial, raw_parts, raw_limit = sys.argv[1:]
    limit = int(raw_limit)
    parts = json.loads(raw_parts)
    client = await create_using_usbmux(serial=serial, connection_type="USB", autopair=False)
    async with client, AfcService(client) as afc:
        path = "/"
        for index, name in enumerate(parts):
            path = posixpath.join(path, name)
            info = await afc.stat(path)
            expected = "S_IFREG" if action == "download" and index == len(parts) - 1 else "S_IFDIR"
            if info["st_ifmt"] != expected:
                raise ValueError("Unsupported media path")
        if action == "list":
            entries = []
            for name in await afc.listdir(path):
                if name in (".", ".."):
                    continue
                try:
                    info = await afc.stat(posixpath.join(path, name))
                except AfcFileNotFoundError:
                    continue
                if info["st_ifmt"] == "S_IFDIR":
                    entries.append({"name": name, "kind": "folder"})
                elif info["st_ifmt"] == "S_IFREG":
                    entries.append({"name": name, "kind": "file", "bytes": info["st_size"]})
                if len(entries) >= limit:
                    break
            print(json.dumps(entries))
        elif action == "download" and parts:
            if info["st_size"] > limit:
                raise SystemExit(27)
            handle = await afc.fopen(path)
            try:
                sys.stdout.buffer.write(await afc.fread(handle, info["st_size"]))
            finally:
                await afc.fclose(handle)


if __name__ == "__main__":
    asyncio.run(main())
