

## Plan: Cambiar esquema de color de verde a naranja con mezcla estética

Solo se modifica `src/index.css` — las variables CSS. No se toca ningún componente.

### Concepto de color

Cambiar el **primary** de verde esmeralda (HSL 160) a un **naranja cálido** (HSL 25-30), y usar tonos terrosos/ámbar para secondary, muted, borders. El sidebar pasa de verde oscuro a un tono oscuro ámbar/marrón cálido. Se conserva el accent como un naranja más brillante para contraste.

### Cambios en `:root` (light mode)

| Variable | Antes | Después |
|----------|-------|---------|
| `--background` | `150 30% 98%` | `30 30% 98%` |
| `--foreground` | `160 25% 15%` | `25 25% 15%` |
| `--card-foreground` | `160 25% 15%` | `25 25% 15%` |
| `--popover-foreground` | `160 25% 15%` | `25 25% 15%` |
| `--primary` | `160 70% 35%` | `25 85% 50%` (naranja fuerte) |
| `--secondary` | `160 30% 90%` | `30 40% 92%` (beige claro) |
| `--secondary-foreground` | `160 25% 25%` | `25 30% 25%` |
| `--muted` | `160 20% 95%` | `30 25% 95%` |
| `--muted-foreground` | `160 15% 45%` | `25 15% 45%` |
| `--accent` | `35 90% 50%` | `160 65% 40%` (verde como acento) |
| `--accent-foreground` | `160 25% 15%` | `0 0% 100%` |
| `--border` | `160 20% 85%` | `30 20% 85%` |
| `--input` | `160 20% 85%` | `30 20% 85%` |
| `--ring` | `160 70% 35%` | `25 85% 50%` |
| `--sidebar-background` | `160 70% 28%` | `20 60% 30%` (marrón naranja oscuro) |
| `--sidebar-primary` | `35 90% 50%` | `35 95% 55%` (naranja brillante) |
| `--sidebar-primary-foreground` | `160 25% 15%` | `25 25% 15%` |
| `--sidebar-accent` | `160 70% 35%` | `25 70% 45%` |
| `--sidebar-border` | `160 70% 35%` | `20 50% 35%` |
| `--sidebar-ring` | `35 90% 50%` | `35 95% 55%` |

### Cambios en `.dark` (dark mode)

Misma lógica: reemplazar hues 160 por 25-30, mantener el naranja como primary, verde como accent invertido.

### Archivo único modificado

`src/index.css` — solo las variables CSS dentro de `:root` y `.dark`.

