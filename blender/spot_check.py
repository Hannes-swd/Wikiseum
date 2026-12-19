# Rendert nur den Strahler von der Seite, um die Ausrichtung zu prüfen
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(OUT, 'spot.glb'))
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0.6, -0.5), rotation=(math.radians(90), 0, 0))  # Wand bei +Y
bpy.ops.object.camera_add(location=(1.2, 0.15, -0.2), rotation=(math.radians(90), 0, math.radians(90)))
sc = bpy.context.scene; sc.camera = bpy.context.object; bpy.context.object.data.lens = 50
bpy.ops.object.light_add(type='SUN', location=(2, 0, 2)); bpy.context.object.data.energy = 3
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.6, 0.6, 1)
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 400
sc.render.filepath = os.path.join(OUT, '_spot_check.png'); bpy.ops.render.render(write_still=True)
