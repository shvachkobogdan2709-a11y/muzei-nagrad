"""Consolidate nearly identical vertices in the Blender-exported museum GLBs."""
import json
import struct
from copy import deepcopy

import numpy as np


def compact_glb(path):
    source = path.read_bytes()
    json_size = struct.unpack_from("<I", source, 12)[0]
    document = json.loads(source[20:20+json_size])
    binary = memoryview(source)[28+json_size:]
    accessors = document["accessors"]
    views = document["bufferViews"]
    document["accessors"] = []
    document["bufferViews"] = []
    packed = bytearray()

    def read(index):
        accessor = accessors[index]
        view = views[accessor["bufferView"]]
        dtype = np.dtype({5123:"<u2", 5125:"<u4", 5126:"<f4"}[accessor["componentType"]])
        width = {"SCALAR":1, "VEC2":2, "VEC3":3}[accessor["type"]]
        offset = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
        return np.ndarray((accessor["count"], width), dtype, binary, offset,
                          (view.get("byteStride", width*dtype.itemsize), dtype.itemsize))

    def append_view(raw, target=None, stride=None):
        record = {"buffer":0, "byteOffset":len(packed), "byteLength":len(raw)}
        if target:
            record["target"] = target
        if stride:
            record["byteStride"] = stride
        packed.extend(raw)
        packed.extend(bytes((-len(packed)) % 4))
        document["bufferViews"].append(record)
        return len(document["bufferViews"])-1

    def append_accessor(old_index, values, target, normalized=False):
        info = deepcopy(accessors[old_index])
        info.pop("byteOffset", None)
        raw = values
        stride = None
        if target == 34962 and values.shape[1]*values.dtype.itemsize % 4:
            width = (4 + values.shape[1]*values.dtype.itemsize-1)//4*4
            padding = width//values.dtype.itemsize-values.shape[1]
            raw = np.pad(values, ((0,0),(0,padding)))
            stride = width
        info["bufferView"] = append_view(raw.tobytes(), target, stride)
        if normalized:
            info["normalized"] = True
        info["count"] = len(values)
        info["componentType"] = {"|i1":5120, "<i2":5122, "<u2":5123, "<u4":5125, "<f4":5126}[values.dtype.str]
        for bound, fn in [("min", np.min), ("max", np.max)]:
            if bound in info:
                info[bound] = fn(values, axis=0).tolist()
        document["accessors"].append(info)
        return len(document["accessors"])-1

    for model in document["meshes"]:
        for primitive in model["primitives"]:
            attributes = primitive["attributes"]
            material = document["materials"][primitive["material"]]["pbrMetallicRoughness"]
            if "baseColorTexture" not in material:
                attributes.pop("TEXCOORD_0", None)
            positions = read(attributes["POSITION"])
            normals = read(attributes["NORMAL"])
            assert abs(positions).max()*400 < 32767
            position_codes = np.rint(positions*400).astype("<i2")
            normal_codes = np.rint(normals*127).astype("i1")
            data = {"POSITION":position_codes, "NORMAL":normal_codes}
            if "TEXCOORD_0" in attributes:
                uv = read(attributes["TEXCOORD_0"])
                assert uv.min() >= -.005 and uv.max() <= 1.005
                data["TEXCOORD_0"] = np.rint(uv.clip(0, 1)*65535).astype("<u2")
            _, unique, inverse = np.unique(np.column_stack(list(data.values())), axis=0,
                                           return_index=True, return_inverse=True)
            indices = inverse[read(primitive["indices"]).reshape(-1, 3)]
            points = position_codes[unique][indices].astype("f")/400
            cross = np.cross(points[:,1]-points[:,0],points[:,2]-points[:,0])
            area = np.linalg.norm(cross, axis=1)
            alignment = np.einsum("ij,ij->i",cross,normal_codes[unique][indices].sum(axis=1)/127)
            indices = indices[(area >= 1e-8) & (alignment >= -1e-7)].reshape(-1, 1)
            for name, old_index in attributes.items():
                attributes[name] = append_accessor(old_index,data[name][unique].copy(),34962,
                                                   normalized=name!="POSITION")
            dtype = "<u2" if len(unique) <= 65536 else "<u4"
            primitive["indices"] = append_accessor(primitive["indices"],indices.astype(dtype),34963)
    for image in document["images"]:
        view = views[image["bufferView"]]
        offset = view.get("byteOffset", 0)
        image["bufferView"] = append_view(binary[offset:offset+view["byteLength"]])
    for node in document["nodes"]:
        if "mesh" in node:
            node["scale"] = [s/400 for s in node.get("scale", [1,1,1])]
    for key in ("extensionsUsed", "extensionsRequired"):
        document.setdefault(key, []).append("KHR_mesh_quantization")
    document["buffers"][0]["byteLength"] = len(packed)
    encoded = json.dumps(document, ensure_ascii=False, separators=(",",":")).encode()
    encoded += b" "*((-len(encoded)) % 4)
    header = struct.pack("<4sIII4s",b"glTF",2,28+len(encoded)+len(packed),len(encoded),b"JSON")
    path.write_bytes(header+encoded+struct.pack("<I4s",len(packed),b"BIN\0")+packed)


if __name__ == "__main__":
    from pathlib import Path
    from sys import argv
    for item in argv[1:]:
        compact_glb(Path(item))
