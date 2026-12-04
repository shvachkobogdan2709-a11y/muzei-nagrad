"""Build the three museum reconstructions with Blender 4.3.

From the repository root:
blender -b -t 4 --python models/build_awards.py -- ../award-review
"""
import math
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from compact_glb import compact_glb
REVIEW = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
REVIEW.mkdir(parents=True, exist_ok=True)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def material(name, color, metal, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    return mat


def mesh(name, vertices, faces, mat, bevel=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    assert all(edge.is_manifold for edge in bm.edges), name
    assert bm.calc_volume(signed=True) > 0, name
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    if bevel:
        modifier = obj.modifiers.new("Rounded stamped edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
        normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj


def slab(name, outline, rear, front, mat, bevel=0.1, crest=None):
    count = len(outline)
    vertices = [(x, y, z) for z in (rear, front) for x, y in outline]
    faces = [tuple(reversed(range(count)))]
    faces += [(i, (i+1) % count, (i+1) % count + count, i+count) for i in range(count)]
    faces += ([tuple(range(count, 2*count))] if crest is None else
              [(i+count, (i+1) % count+count, 2*count) for i in range(count)])
    if crest is not None:
        vertices.append(crest)
    return mesh(name, vertices, faces, mat, bevel)


def ellipse(rx, ry, y=0, x=0, count=72):
    return [(x+rx*math.cos(a), y+ry*math.sin(a))
            for a in np.linspace(0, math.tau, count, endpoint=False)]


def star(outer, inner, y=0, x=0):
    return [(x+r*math.cos(math.pi/2+i*math.pi/5), y+r*math.sin(math.pi/2+i*math.pi/5))
            for i, r in enumerate([outer, inner]*5)]


def wire(name, points, radius, mat, closed=False):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    data.use_fill_caps = True
    spline = data.splines.new("POLY")
    spline.points.add(len(points)-1)
    for vertex, point in zip(spline.points, points):
        vertex.co = (*point, 1)
    spline.use_cyclic_u = closed
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    return obj


def rim(name, outline, z, radius, mat):
    return wire(name, [(x, y, z) for x, y in outline], radius, mat, True)


def loop(name, y, radius, mat, turned=False):
    outline = ellipse(radius, radius, count=32)
    return wire(name, [(0, y+b, a) if turned else (a, y+b, 0) for a,b in outline],
                .42, mat, True)


def relief_text(body, x, y, z, width, mat, rear=False, angle=0):
    data = bpy.data.curves.new(body, "FONT")
    data.body = body
    data.font = bpy.data.fonts.load(FONT, check_existing=True)
    data.align_x = "CENTER"
    data.align_y = "CENTER"
    data.resolution_u = 4
    obj = bpy.data.objects.new(body, data)
    bpy.context.collection.objects.link(obj)
    data.materials.append(mat)
    bpy.context.view_layer.update()
    data.size = width / obj.dimensions.x
    data.extrude = .085
    obj.location = (x, y, z)
    obj.rotation_euler = (0, math.pi if rear else 0, angle)


def cloth_material(kind):
    mat = material("Silk moiré", (.30, .016, .023), 0, .83)
    size = 256
    y, x = np.mgrid[0:size, 0:size] / size
    color = np.broadcast_to(np.array([118., 9., 18.]), (size, size, 3)).copy()
    # The diagonally folded faces of the pentagonal ribbon are visible in the card photographs.
    seam = .50 - .19*y
    if kind == "lenin":
        for position in (.021, .051):
            left = .075+.177*y+position
            folded = .65-.43*y+position
            right = .95-.207*y-position
            color[(abs(x-left)<.009) | (abs(x-right)<.009) |
                  (abs(x-folded)<.009)] = [204, 148, 48]
    if kind == "october":
        for position in (-.046,-.023,0,.023,.046):
            left = .24+.229*y+position
            right = .679-.123*y+position
            color[(abs(x-left)<.0065) | (abs(x-right)<.0065)] = [69, 135, 181]
    crease = 1-.17*np.exp(-((x-seam)/.013)**2) if kind != "hammer" else 1
    weave = crease*(1+.11*np.sin(2*np.pi*(y*62+.42*np.sin(x*12+y*9)))+.031*np.cos(2*np.pi*x*91))
    srgb = np.clip(color*weave[..., None]/255, 0, 1)
    linear = np.where(srgb < .04045, srgb/12.92, ((srgb+.055)/1.055)**2.4)
    tex = bpy.data.images.new(kind+" ribbon", size, size)
    tex.pixels.foreach_set(np.dstack((linear, np.ones_like(x))).astype("f").ravel())
    tex.pack()
    tree = mat.node_tree
    image = tree.nodes.new("ShaderNodeTexImage")
    image.image = tex
    tree.links.new(image.outputs["Color"], tree.nodes.get("Principled BSDF").inputs["Base Color"])
    return mat


def ribbon(outline, center, width, height, mat):
    obj = slab("Silk ribbon", outline, -1.02, 1.07, mat, .18)
    uv = obj.data.uv_layers.new()
    for poly in obj.data.polygons:
        for index in poly.loop_indices:
            x,y,z = obj.data.vertices[obj.data.loops[index].vertex_index].co
            uv.data[index].uv = (.5+x/width, .5+(y-center)/height)


def suspension(kind, top, gold, steel):
    rectangular = kind == "hammer"
    center = top + (12.2 if rectangular else 23.8)
    if rectangular:
        outline = [(-13, center-7), (13, center-7), (14, center-5.8), (14, center+5.8),
                   (13, center+7), (-13, center+7), (-14, center+5.8), (-14, center-5.8)]
        fabric = [(-12,center-5.7),(12,center-5.7),(12,center+5.7),(-12,center+5.7)]
        ribbon(fabric, center, 24, 12, cloth_material(kind))
        slab("Gilt mounting plate", outline, -.79, .78, gold, .32)
        cup = ellipse(6.65, 6.65, center)
        slab("Threaded retaining nut", cup, -3.1, -.83, gold, .65)
        rim("Rolled edge of nut", ellipse(5.85, 5.85, center), -3.06, .20, gold)
        slab("Screw end", ellipse(1.05, 1.05, center, count=24), -3.55, -3, gold, .16)
        hanger_bottom = center-7
    else:
        def pent(scale):
            return [(x*scale,center+y*scale) for x,y in
                    [(0,-19.8),(21.8,-9.6),(12.4,19.5),(-12.4,19.5),(-21.8,-9.6)]]
        slab("Pentagonal suspension plate", pent(.97), -.84, .82, steel, .25)
        ribbon(pent(1), center, 44, 40, cloth_material(kind))
        inner = [(x*.83,center+(y-center)*.80) for x,y in pent(1)]
        slab("Exposed metal backing", inner, -1.31, -.94, steel, .20)
        wire("Hinged pin", [(-13,center+8,-2.05),(11,center+8,-2.05),
                            (13,center+7.5,-1.7)], .36, steel)
        for x in (-12,12):
            slab("Pin hinge or catch", ellipse(1.9,1.3,center+8,x,20), -2.04,-1.28,steel,.24)
        hanger_bottom = center-19.8
    loop("Integral award eye", top+.62, 1.10, gold)
    loop("Articulated suspension ring", (top+hanger_bottom)/2, 1.75, gold, True)
    loop("Suspension eye", hanger_bottom-.55, .98, gold)


def emblem(x, y, z, scale, gold, substrate):
    def points(outline):
        return [(x+a*scale,y+b*scale) for a,b in outline]
    blade = [(5.9*math.cos(a)-1,5.9*math.sin(a)+.9) for a in np.linspace(-1.35,1.37,30)]
    blade += [(4.6*math.cos(a)-1.4,4.6*math.sin(a)+1.4) for a in np.linspace(1.47,-1.26,27)]
    slab("Sickle blade", points(blade), substrate,z+.28,gold,.12)
    slab("Sickle handle", points([(-4.3,-4.8),(-1.4,-2.3),(-.35,-3.3),(-3.1,-6.2),(-4.5,-5.7)]),
         substrate+.01,z+.18,gold,.14)
    slab("Hammer handle", points([(-3.1,1.8),(-2.2,2.7),(4.5,-4.05),(3.4,-5.1)]),substrate+.02,z+.08,gold,.10)
    slab("Hammer head", points([(-5.65,1.1),(-2.6,4.6),(-.55,2.55),(-4,-.92)]),substrate+.03,z+.34,gold,.12)


def hammer(gold, silver, enamel, dark):
    slab("Faceted gold star", star(16.75,7.15), -1.05,.08,gold,.055,crest=(0,0,1.06))
    rim("Raised reverse border", star(15.6,6.65), -1.06,.16,gold)
    emblem(0,0,1.12,1.05,gold,.43)
    for line,y,width in [("ГЕРОЙ",2.0,5.1),("СОЦИАЛИСТИЧЕСКОГО",.05,12.7),("ТРУДА",-1.92,5.2)]:
        relief_text(line,0,y,-1.09,width,gold,True)
    suspension("hammer",16.75,gold,silver)


def banner(outline, gold, enamel, z, substrate):
    cx=sum(x for x,y in outline)/len(outline)
    cy=sum(y for x,y in outline)/len(outline)
    slab("Flag gold bezel",outline,substrate,z,gold,.15)
    slab("Inset red enamel flag",[(cx+.91*(x-cx),cy+.89*(y-cy)) for x,y in outline],
         z-.12,z+.19,enamel,.12)


def portrait(silver):
    # The silhouette and separate low relief features follow the museum card's left-facing bust.
    profile = [(-10,-8),(-9,-5.6),(-5.4,-4.25),(-4.5,-2.5),(-6.2,-1.8),(-6.65,-.6),
               (-7.35,-.25),(-6.83,.5),(-8.2,.95),(-8.03,1.6),(-6.8,3.8),(-6.55,5.9),
               (-5.45,7.5),(-3.8,8.35),(-1.7,8.65),(.25,8.35),(2,7.55),(3.4,6.2),
               (4.15,4.1),(4.1,1.9),(3.4,-.9),(2.65,-2.7),(4.6,-4.35),(8.2,-6.1),
               (9.1,-8.6),(6.4,-10.3),(2.8,-11.6),(-1.7,-11.8),(-6.25,-10.5)]
    slab("Platinum portrait silhouette",profile,1.74,2.22,silver,.36)
    details = [
        ("Skull relief",ellipse(4.85,4.40,3.85,-1.25,32),2.52),
        ("Cheek", [(-6.85,1.36),(-5.1,2.05),(-3.6,1.8),(-2.5,.4),(-3.2,-1.95),(-5.2,-2.05)],2.58),
        ("Ear",ellipse(1.02,1.42,.84,.42,24),2.70),
        ("Brow",[(-6.55,3.32),(-5.32,3.58),(-4.35,3.06),(-5.38,2.86),(-6.5,2.92)],2.52),
        ("Beard",[(-6.38,-1.48),(-5.4,-1.51),(-4.4,-.76),(-4.45,-2.8),(-5.06,-3.49)],2.51),
        ("Coat lapel",[(-4.55,-4.48),(-2.26,-5.41),(-.33,-10.98),(-3.02,-8.37),(-4.66,-7.39)],2.54),
        ("Collar",[(2.15,-3.36),(4.29,-4.92),(4.35,-6.2),(2.97,-6.46),(.22,-9.53)],2.54),
    ]
    for name, outline, front in details:
        slab(name,outline,2.12,front,silver,.21)


def lenin(gold, silver, enamel, dark):
    outline = ellipse(18.9,20.4)
    slab("Oval gold body",outline,-1.39,1.12,gold,.32)
    slab("Recessed field",ellipse(12.55,12.55),1.08,1.83,dark,.24)
    rim("Medallion gold bezel",ellipse(12.74,12.74),1.80,.34,gold)
    portrait(silver)
    for side in (-1,1):
        for row in (0,1):
            for i in range(13):
                angle=math.radians(270+side*(12+i*11))
                if side==1 and i>6:
                    continue
                rx,ry=15.0+row*2.15,16.0+row*2.25
                x,y=rx*math.cos(angle),ry*math.sin(angle)
                turn=angle+(.53 if side==1 else -.53)
                head=[(x+u*math.cos(turn)-v*math.sin(turn),y+u*math.sin(turn)+v*math.cos(turn))
                      for u,v in [(0,-2.14),(.58,-.65),(.72,.6),(0,2.19),(-.72,.6),(-.58,-.65)]]
                slab("Wheat kernel",head,.97,2.0+row*.12,gold,.19,crest=(x,y,2.61))
    flag=[(-5,19.8),(1.6,19.1),(8.5,16.2),(14.6,12.2),(17.65,7.05),(18.65,1.15),
          (17.85,-4.4),(15.65,-9.3),(10.65,-7.55),(12.55,-1.3),(12.4,3.85),(9.75,8.15),
          (5.9,11.3),(1.7,12.65),(-2.85,13.2)]
    banner(flag,gold,enamel,2.7,1.01)
    wire("Flag staff",[(-5.15,20.5,2.37),(-2.82,13.3,2.61)],.49,gold)
    for letter,x,y,angle in zip("ЛЕНИН",[-.7,2.5,5.8,8.8,11.3],[16.49,15.87,14.61,12.87,10.58],
                                [-.14,-.27,-.38,-.57,-.72]):
        relief_text(letter,x,y,2.98,2.35,gold,angle=angle)
    slab("Star gold border",star(4.05,1.82,5.25,-15.0),1.74,2.83,gold,.12)
    slab("Star ruby enamel",star(3.2,1.42,5.25,-15.0),2.78,2.98,enamel,.08)
    emblem(0,-16.55,2.08,.64,gold,.99)
    for x,y in [(0,8.5),(-6.8,-4.7),(6.8,-4.7)]:
        slab("Medallion rivet",ellipse(.83,.83,y,x,24),-1.74,-1.33,gold,.13)
    for line,y,width in [("ЛЕНИНГРАДСКИЙ",14,11),("МОНЕТНЫЙ",11.9,7),("ДВОР",10.18,3.3)]:
        relief_text(line,0,y,-1.4,width,gold,True)
    suspension("lenin",20.4,gold,silver)


def aurora(silver, dark):
    slab("Cruiser hull",[(-10.0,-5),(-6,-5.4),(2,-6),(10.0,-5.5),(7.7,-7.6),
                         (2.8,-8.35),(-6.1,-7.6),(-8.55,-6.95)],2.92,3.69,silver,.16)
    slab("Battery deck",[(-8,-5.2),(-7.3,-4.2),(-3.8,-4.25),(-3.5,-3.1),(3.6,-3.39),
                        (4.35,-4.55),(8,-4.55),(8.8,-5.65)],2.91,3.45,silver,.12)
    for i in range(3):
        x=-5.0+i*2.26
        y=-1.52-i*.48
        slab("Aurora funnel",[(x-.53,-4.45),(x-.64,y),(x+.35,y+.06),(x+.67,-4.55)],
             2.92,3.54,silver,.13)
        wire("Funnel cap",[(x-.66,y,3.54),(x+.39,y+.06,3.54)],.10,silver)
    for x,y in [(-7.3,1.5),(4.15,-.15)]:
        wire("Cruiser mast",[(x+.62,-4.5,3.37),(x,y,3.52)],.13,silver)
        wire("Yardarm",[(x-1.05,y-1.75,3.51),(x+1.12,y-1.75,3.47)],.095,silver)
    for i in range(7):
        x=-6.1+i*1.72
        slab("Porthole",ellipse(.23,.17,-6.28-.06*i,x,12),3.672,3.733,dark,.014)
    for i in range(3):
        y=-8.67-i*.62
        for j in range(3):
            x=-6.8+j*4.2+(i%2)*.75
            wire("Waterline relief",[(x,y,3.08),(x+1.1,y+.14,3.13),(x+2.55,y,3.08)],.095,silver)


def october(gold, silver, enamel, dark):
    outline=[]
    for i in range(5):
        theta=math.pi/2+(i+.5)*math.tau/5
        for j in range(-5,6):
            a=theta+j*.043
            r=20.1-abs(j)*.42
            outline.append((r*math.cos(a),r*math.sin(a)))
    slab("Silver radial field",outline,-1.5,.75,silver,.11)
    for x,y in outline:
        r=math.hypot(x,y)
        d=math.atan2(y,x)
        outer=[(x*.975,y*.975),((r-1.18)*math.cos(d-.022),(r-1.18)*math.sin(d-.022)),
               (x*.47,y*.47),((r-1.18)*math.cos(d+.022),(r-1.18)*math.sin(d+.022))]
        slab("Chased silver ray",outer,.62,.98,silver,.04,crest=(x*.74,y*.74,1.53))
    slab("Silver star backing",star(22.61,10.57),-1.42,.34,silver,.14)
    slab("Gilt star frame",star(22.65,10.6),.24,1.73,gold,.15)
    slab("Ruby enamel star",star(21.1,9.85),1.58,2.08,enamel,.12)
    shield=[(0,-12.1),(-8.55,-9.2),(-11.1,3.0),(0,7.5),(11.1,3.0),(8.55,-9.2)]
    slab("Aurora medallion rim",shield,1.92,2.94,silver,.18)
    slab("Oxidized silver field",[(x*.91,y*.90) for x,y in shield],2.82,3.04,dark,.10)
    aurora(silver,dark)
    flag=[(-9.1,12.2),(-4.7,13.7),(.1,13.74),(4.35,12.46),(8.6,12.46),
          (8.9,4.65),(4.66,4.36),(-.15,5.55),(-4.35,5.72),(-8.45,4.1)]
    banner(flag,gold,enamel,3.59,1.94)
    wire("Flag pole",[(-9.38,12.82,3.19),(-8.67,3.91,3.50)],.36,gold)
    relief_text("ОКТЯБРЬСКАЯ",-.34,10.1,3.86,14.9,gold)
    relief_text("РЕВОЛЮЦИЯ",.1,7.23,3.86,13.1,gold)
    emblem(0,-11.3,3.17,.64,gold,1.62)
    for x,y in [(-6.6,4.0),(6.6,4.0),(0,-7.2),(0,-12.1)]:
        slab("Reverse rivet",ellipse(.73,.73,y,x,24),-1.81,-1.36,silver,.11)
    for line,y,width in [("МОНЕТНЫЙ",3.9,8.2),("ДВОР",1.94,4.1)]:
        relief_text(line,0,y,-1.51,width,silver,True)
    suspension("october",22.65,gold,silver)


def render(key, center, height):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 520
    scene.render.resolution_y = 600
    scene.render.resolution_percentage = 100
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.24,.26,.30,1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .54
    target = Vector((0,center,0))
    for name, offset, energy, size in [
        ("Key",(-56,60,74),340000,72),("Fill",(48,-24,47),150000,61),
        ("Rear",(-36,38,-62),260000,57),("Edge",(55,12,-30),130000,52)]:
        data=bpy.data.lights.new(name,"AREA")
        data.energy=energy
        data.shape="DISK"
        data.size=size
        obj=bpy.data.objects.new(name,data)
        bpy.context.collection.objects.link(obj)
        obj.location=target+Vector(offset)
        obj.rotation_euler=(target-obj.location).to_track_quat("-Z","Y").to_euler()
    data=bpy.data.cameras.new("Review camera")
    data.type="ORTHO"
    data.ortho_scale=height*1.14
    data.clip_end=500
    obj=bpy.data.objects.new("Review camera",data)
    bpy.context.collection.objects.link(obj)
    scene.camera=obj
    for name, degrees in [("front",0),("rear",180),("side",90),("45",45)]:
        angle=math.radians(degrees)
        obj.location=target+Vector((130*math.sin(angle),0,130*math.cos(angle)))
        obj.rotation_euler=(0,angle,0)
        scene.render.filepath=str(REVIEW/f"{key}-{name}.png")
        bpy.ops.render.render(write_still=True)


def build(key, model):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    gold=material("Warm struck gold",(.59,.38,.133),.88,.34)
    silver=material("Satin silver and platinum",(.57,.59,.63),.88,.38)
    enamel=material("Ruby vitreous enamel",(.29,.012,.02),.12,.28)
    dark=material("Oxidized medallion",(.13,.144,.158),.72,.45)
    model(gold,silver,enamel,dark)
    # Bake modifiers, then batch by material to limit browser draw calls.
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.convert(target="MESH")
    parts=list(bpy.context.selected_objects)
    bpy.context.view_layer.update()
    bounds=[obj.matrix_world@Vector(corner) for obj in parts for corner in obj.bound_box]
    min_y=min(v.y for v in bounds)
    max_y=max(v.y for v in bounds)
    center=(min_y+max_y)/2
    groups = {}
    for obj in parts:
        groups.setdefault(obj.data.materials[0], []).append(obj)
    for mat, group in groups.items():
        bpy.ops.object.select_all(action="DESELECT")
        for obj in group:
            obj.select_set(True)
        bpy.context.view_layer.objects.active=group[0]
        bpy.ops.object.join()
        group[0].name=mat.name
    parts=list(bpy.context.scene.objects)
    for obj in parts:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00002)
        bmesh.ops.triangulate(bm, faces=list(bm.faces))
        bmesh.ops.dissolve_degenerate(bm, edges=list(bm.edges), dist=.00002)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.validate(clean_customdata=True)
        for polygon in obj.data.polygons:
            polygon.use_smooth = False
        obj.data.update()
    original={obj:obj.matrix_world.copy() for obj in parts}
    transform=(Matrix.Scale(.001,4) @ Matrix.Rotation(math.pi/2,4,"X")
               @ Matrix.Translation(Vector((0,-center,0))))
    for obj in parts:
        obj.matrix_world=transform@original[obj]
    glb = ROOT/f"{key}.glb"
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format="GLB",
                              export_texcoords=True,export_normals=True)
    compact_glb(glb)
    for obj in parts:
        obj.matrix_world=original[obj]
    render(key,center,max_y-min_y)


for key, model in [("hammer",hammer),("lenin",lenin),("october",october)]:
    build(key,model)
