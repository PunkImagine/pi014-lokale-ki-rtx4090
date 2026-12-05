# Wird vor dem Skript des Modells geladen. Begrenzt jeden Render im Lauf auf eine
# CPU-Vorschau (960x540, wenige Samples). Die Endbilder rendert das Harness nach dem Lauf.
import bpy


def _vorschau(scene, *_):
    r = scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = 960, 540, 100
    if r.engine == "CYCLES":
        scene.cycles.device = "CPU"
        scene.cycles.samples = min(scene.cycles.samples, 16)
    elif hasattr(scene, "eevee"):
        try:
            scene.eevee.taa_render_samples = min(scene.eevee.taa_render_samples, 16)
        except AttributeError:
            pass


bpy.app.handlers.render_pre.append(_vorschau)
