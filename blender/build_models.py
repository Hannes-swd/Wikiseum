# Erzeugt die 3D-Modelle für das Wikiseum und exportiert sie als GLB.
# Aufruf: blender --background --factory-startup --python build_models.py
# Konvention: Blender Z = oben, Vorderseite zeigt nach -Y (=> in three.js +Z).
import bpy, bmesh, math, os, random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models')
os.makedirs(OUT, exist_ok=True)
random.seed(7)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def material(name, color, rough=0.5, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m

def finish(obj, mat, bevel=0.0, segs=3, smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if bevel > 0:
        mod = obj.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = segs
        mod.limit_method = 'ANGLE'
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
        try:
            obj.data.shade_smooth_by_angle(angle=math.radians(35)) if hasattr(obj.data, 'shade_smooth_by_angle') else None
        except Exception:
            pass
        try:
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        except Exception:
            pass
    return obj

def box(name, size, loc, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, mat, bevel)

def cyl(name, r, depth, loc, mat, verts=64, bevel=0.0, rot=(0, 0, 0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    return finish(o, mat, bevel)

def export(name):
    bpy.ops.object.select_all(action='SELECT')
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True)
    print('EXPORT', path)

# ------------------------------------------------------------------ Portal
# Innere Öffnung: halbe Breite 0.9, gerade bis z=2.0, Halbkreis oben (Scheitel z=2.9).
def build_portal():
    reset()
    metal = material('PortalMetal', (0.05, 0.05, 0.06), rough=0.28, metal=1.0)
    glow = material('Glow', (1, 1, 1), rough=0.3, emit=(1, 1, 1), strength=4.0)
    stone = material('Threshold', (0.12, 0.12, 0.13), rough=0.35)

    def arch_points(r_off, n=40):
        hw = 0.9 + r_off
        pts = [(-hw, 0.0)]
        pts.append((-hw, 2.0))
        for i in range(1, n):
            a = math.pi - math.pi * i / n
            pts.append((math.cos(a) * hw, 2.0 + math.sin(a) * hw))
        pts.append((hw, 2.0))
        pts.append((hw, 0.0))
        return pts

    def arch_band(name, inner, outer, y0, y1, mat):
        # Band zwischen zwei Bogenlinien, extrudiert in der Tiefe (y)
        bm = bmesh.new()
        a = arch_points(inner); b = arch_points(outer)
        rows = []
        for (x1, z1), (x2, z2) in zip(a, b):
            rows.append([bm.verts.new((x1, y0, z1)), bm.verts.new((x2, y0, z2)),
                         bm.verts.new((x2, y1, z2)), bm.verts.new((x1, y1, z1))])
        for i in range(len(rows) - 1):
            r0, r1 = rows[i], rows[i + 1]
            for k in range(4):
                bm.faces.new((r0[k], r0[(k + 1) % 4], r1[(k + 1) % 4], r1[k]))
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        return finish(o, mat, bevel=0.012, segs=2)

    arch_band('Frame', 0.0, 0.16, -0.28, 0.0, metal)
    arch_band('GlowLine', 0.16, 0.19, -0.2, -0.02, glow)
    # Schwelle
    box('Threshold', (2.5, 0.9, 0.05), (0, -0.45, 0.025), stone, bevel=0.015)
    export('portal')

# ------------------------------------------------------------------ Bank
def build_bench():
    reset()
    oak = material('Oak', (0.55, 0.36, 0.2), rough=0.45)
    black = material('BlackSteel', (0.03, 0.03, 0.03), rough=0.35, metal=1.0)
    box('Seat', (2.2, 0.55, 0.07), (0, 0, 0.435), oak, bevel=0.012)
    for x in (-0.85, 0.85):
        for y in (-0.22, 0.22):
            box('Leg', (0.04, 0.04, 0.4), (x, y, 0.2), black, bevel=0.004)
        box('Bar', (0.04, 0.48, 0.04), (x, 0, 0.38), black, bevel=0.004)
        box('Foot', (0.04, 0.48, 0.03), (x, 0, 0.015), black, bevel=0.004)
    export('bench')

# ------------------------------------------------------------------ Sockel für die Eingangshalle
def build_plinth():
    reset()
    white = material('WhiteStone', (0.86, 0.86, 0.84), rough=0.22)
    dark = material('DarkStone', (0.08, 0.08, 0.09), rough=0.3)
    glow = material('Glow', (1, 1, 1), rough=0.3, emit=(1, 1, 1), strength=4.0)
    cyl('Base', 1.6, 0.12, (0, 0, 0.06), dark, bevel=0.02)
    cyl('Body', 1.4, 0.5, (0, 0, 0.37), white, bevel=0.03)
    cyl('Top', 1.15, 0.06, (0, 0, 0.65), white, bevel=0.015)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.42, minor_radius=0.018, major_segments=96, minor_segments=8, location=(0, 0, 0.62))
    finish(bpy.context.object, glow)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.62, minor_radius=0.012, major_segments=96, minor_segments=8, location=(0, 0, 0.125))
    finish(bpy.context.object, glow)
    export('plinth')

# ------------------------------------------------------------------ Deckenstrahler (hängt nach unten, zielt nach +Y = zur Wand)
def build_spot():
    reset()
    black = material('SpotBody', (0.02, 0.02, 0.02), rough=0.3, metal=0.6)
    glow = material('Glow', (1, 0.95, 0.85), rough=0.3, emit=(1, 0.95, 0.85), strength=6.0)
    cyl('Mount', 0.06, 0.03, (0, 0, -0.015), black, verts=32, bevel=0.005)
    cyl('Stem', 0.012, 0.22, (0, 0, -0.13), black, verts=12)
    tilt = math.radians(55)
    # Gehäuse entlang einer Achse, die nach +Y und unten zeigt
    dy, dz = math.sin(tilt), -math.cos(tilt)
    cx, cz = 0.0, -0.26
    cyl('Body', 0.065, 0.22, (0, cx + dy * 0.02, cz + dz * 0.02), black, verts=40, bevel=0.008, rot=(tilt, 0, 0))
    cyl('Lens', 0.05, 0.01, (0, dy * 0.13, cz + dz * 0.13), glow, verts=40, rot=(tilt, 0, 0))
    export('spot')

# ------------------------------------------------------------------ Pflanze (Bogenhanf-artig)
def build_plant():
    reset()
    pot = material('Pot', (0.9, 0.89, 0.86), rough=0.55)
    soil = material('Soil', (0.06, 0.045, 0.035), rough=0.95)
    g1 = material('Leaf1', (0.05, 0.22, 0.09), rough=0.45)
    g2 = material('Leaf2', (0.12, 0.32, 0.12), rough=0.5)
    cyl('Pot', 0.24, 0.55, (0, 0, 0.275), pot, verts=48, bevel=0.02, r2=0.3)
    cyl('Soil', 0.27, 0.02, (0, 0, 0.53), soil, verts=48)
    for i in range(16):
        a = random.uniform(0, math.tau)
        rr = random.uniform(0.0, 0.16)
        h = random.uniform(0.7, 1.25)
        x, y = math.cos(a) * rr, math.sin(a) * rr
        bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.055, radius2=0.0, depth=h, location=(x, y, 0.53 + h / 2))
        o = bpy.context.object
        o.scale = (1.0, 0.22, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        o.rotation_euler = (random.uniform(-0.25, 0.25) + math.sin(a) * 0.15, random.uniform(-0.25, 0.25) - math.cos(a) * 0.15, random.uniform(0, math.pi))
        finish(o, g1 if i % 2 else g2)
    export('plant')

# ------------------------------------------------------------------ Vorschau-Rendering aller Modelle
def render_preview():
    reset()
    names = ['portal', 'bench', 'plinth', 'spot', 'plant']
    xs = [-4.2, -1.3, 1.6, 3.6, 5.2]
    for n, x in zip(names, xs):
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, n + '.glb'))
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location.x += x
                if n == 'spot':
                    o.location.z += 2.2
    floor = material('Floor', (0.8, 0.8, 0.78), rough=0.6)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); finish(bpy.context.object, floor, smooth=False)
    wall = material('Wall', (0.92, 0.92, 0.9), rough=0.9)
    box('Wall', (30, 0.2, 6), (0, 0.1, 3), wall)
    bpy.ops.object.camera_add(location=(0.5, -11.5, 3.2), rotation=(math.radians(80), 0, 0))
    bpy.context.scene.camera = bpy.context.object
    bpy.context.object.data.lens = 30
    bpy.ops.object.light_add(type='AREA', location=(0, -4, 6))
    bpy.context.object.data.energy = 1500; bpy.context.object.data.size = 8
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 10), rotation=(math.radians(40), math.radians(-25), 0))
    bpy.context.object.data.energy = 2.5
    world = bpy.data.worlds.new('W'); bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.35, 0.37, 1)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'BLENDER_WORKBENCH'):
        try:
            sc.render.engine = eng
            break
        except Exception:
            continue
    sc.render.resolution_x, sc.render.resolution_y = 1400, 700
    sc.render.filepath = os.path.join(OUT, '_preview.png')
    bpy.ops.render.render(write_still=True)
    print('PREVIEW', sc.render.filepath, sc.render.engine)

build_portal()
build_bench()
build_plinth()
build_spot()
build_plant()
render_preview()
