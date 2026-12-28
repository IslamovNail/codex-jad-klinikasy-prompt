"""Мата өрімі, тері, ағаш материалдарының ұсақ рельефі: hi_material-ға қосымша түйіндер."""
import bpy


def weave(hm, pitch=.05, depth=.006, twill=False):
    """Өрім: беттің басым бағытына қарай (үш жазықтық) жіп суреті."""
    nt = hm['m'].node_tree; N, L = nt.nodes.new, nt.links.new; g = N('ShaderNodeNewGeometry'); sp = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], sp.inputs[0]); sn = N('ShaderNodeSeparateXYZ'); L(g.outputs['True Normal'], sn.inputs[0])

    def m(op, a, b=None, c=None):
        n = N('ShaderNodeMath'); n.operation = op
        for i, q in enumerate((a, b, c)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[i].default_value = q
            else: L(q, n.inputs[i])
        return n.outputs[0]
    X, Y, Z = [m('DIVIDE', sp.outputs[i], pitch) for i in range(3)]; ax, ay, az = [m('ABSOLUTE', sn.outputs[i]) for i in range(3)]

    def pat(u, v):
        fu, fv = m('FLOOR', u), m('FLOOR', v); k = m('ADD', fu, fv) if not twill else m('FLOOR', m('DIVIDE', m('ADD', fu, fv), 2)); ch = m('PINGPONG', k, 1.0)
        a = m('ABSOLUTE', m('SINE', m('MULTIPLY', u, 3.14159))); b = m('ABSOLUTE', m('SINE', m('MULTIPLY', v, 3.14159))); return m('ADD', m('MULTIPLY', a, ch), m('MULTIPLY', b, m('SUBTRACT', 1, ch)))
    isz = m('GREATER_THAN', az, m('MAXIMUM', ax, ay)); isy = m('MULTIPLY', m('GREATER_THAN', ay, ax), m('SUBTRACT', 1, isz)); isx = m('SUBTRACT', 1, m('ADD', isz, isy))
    h = m('ADD', m('ADD', m('MULTIPLY', pat(X, Y), isz), m('MULTIPLY', pat(X, Z), isy)), m('MULTIPLY', pat(Y, Z), isx))
    di = next(n for n in nt.nodes if n.type == 'BSDF_DIFFUSE'); b = N('ShaderNodeBump'); b.inputs['Distance'].default_value = depth; L(h, b.inputs['Height'])
    if di.inputs['Normal'].links: L(di.inputs['Normal'].links[0].from_socket, b.inputs['Normal'])
    L(b.outputs[0], di.inputs['Normal'])
    # жіп арасы сәл қараңғы
    em = next(n for n in nt.nodes if n.type == 'EMISSION'); at = next(n for n in nt.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == 'col'); mx = N('ShaderNodeVectorMath'); mx.operation = 'SCALE'; L(at.outputs['Color'], mx.inputs[0]); L(m('ADD', m('MULTIPLY', h, .45), .62), mx.inputs['Scale'])
    hm['color'] = lambda: (L(mx.outputs[0], em.inputs['Color']), L(em.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface']))


def leather(hm, scale=9, depth=.012):
    nt = hm['m'].node_tree; N, L = nt.nodes.new, nt.links.new; g = N('ShaderNodeNewGeometry'); v = N('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = scale; L(g.outputs['Position'], v.inputs['Vector'])
    r = N('ShaderNodeMapRange'); r.inputs['From Max'].default_value = .09; L(v.outputs[0], r.inputs['Value']); di = next(n for n in nt.nodes if n.type == 'BSDF_DIFFUSE'); b = N('ShaderNodeBump'); b.inputs['Distance'].default_value = depth; L(r.outputs[0], b.inputs['Height'])
    if di.inputs['Normal'].links: L(di.inputs['Normal'].links[0].from_socket, b.inputs['Normal'])
    L(b.outputs[0], di.inputs['Normal'])
