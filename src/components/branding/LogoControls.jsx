import React from "react";
import { Input } from "@/components/ui/input";
import { ColorField, Group, Range, SelectField, Toggle } from "./LogoFields";

const SHAPES = [["square", "Square"], ["rounded", "Rounded"], ["circle", "Circle"]];
const FONTS = [["Arial, sans-serif", "Sans"], ["Georgia, serif", "Serif"], ["'Courier New', monospace", "Typewriter"], ["'Brush Script MT', cursive", "Script"], ["Impact, sans-serif", "Poster"]];

export default function LogoControls({ settings: s, hasImage, set }) {
  return (
    <div className="space-y-2">
      {hasImage && (
        <>
          <Group title="Size & position" open>
            <Range label="Zoom" unit="%" value={s.zoom} min={25} max={300} onChange={set("zoom")} />
            <Range label="Left / right" value={s.x} min={-50} max={50} onChange={set("x")} />
            <Range label="Up / down" value={s.y} min={-50} max={50} onChange={set("y")} />
            <Range label="Padding" unit="%" value={s.padding} min={0} max={30} onChange={set("padding")} />
            <Range label="Rotate" unit="°" value={s.rotate} min={-180} max={180} onChange={set("rotate")} />
            <Toggle label="Flip horizontally" checked={s.flipX} onChange={set("flipX")} />
            <Toggle label="Flip vertically" checked={s.flipY} onChange={set("flipY")} />
          </Group>
          <Group title="Colors">
            <Range label="Brightness" value={s.brightness} min={-100} max={100} onChange={set("brightness")} />
            <Range label="Contrast" value={s.contrast} min={-100} max={100} onChange={set("contrast")} />
            <Range label="Saturation" unit="%" value={s.saturation} min={0} max={200} onChange={set("saturation")} />
            <Range label="Opacity" unit="%" value={s.opacity} min={10} max={100} onChange={set("opacity")} />
            <Toggle label="Recolor to one color" checked={s.tint} onChange={set("tint")} />
            {s.tint && <ColorField label="Logo color" value={s.tintColor} onChange={set("tintColor")} />}
            <Toggle label="Remove plain background" checked={s.removeBg} onChange={set("removeBg")} />
            {s.removeBg && <Range label="Removal strength" value={s.tolerance} min={5} max={150} onChange={set("tolerance")} />}
          </Group>
        </>
      )}
      <Group title="Shape & background" open={!hasImage}>
        <SelectField label="Shape" value={s.shape} options={SHAPES} onChange={set("shape")} />
        <Toggle label="Transparent background" checked={s.transparent} onChange={set("transparent")} />
        {!s.transparent && <ColorField label="Background color" value={s.bgColor} onChange={set("bgColor")} />}
        <Range label="Border thickness" value={s.borderWidth} min={0} max={40} onChange={set("borderWidth")} />
        {s.borderWidth > 0 && <ColorField label="Border color" value={s.borderColor} onChange={set("borderColor")} />}
      </Group>
      <Group title="Text" open={!hasImage}>
        <Input aria-label="Logo text" placeholder="Add text to your logo" maxLength={40} value={s.text} onChange={(e) => set("text")(e.target.value)} />
        <SelectField label="Font style" value={s.font} options={FONTS} onChange={set("font")} />
        <Toggle label="Bold" checked={s.bold} onChange={set("bold")} />
        <ColorField label="Text color" value={s.textColor} onChange={set("textColor")} />
        <Range label="Text size" value={s.textSize} min={20} max={180} onChange={set("textSize")} />
        <Range label="Text height" unit="%" value={s.textY} min={5} max={95} onChange={set("textY")} />
      </Group>
    </div>
  );
}