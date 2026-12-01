import type { ExtensionContext } from "@oh-my-pi/pi-coding-agent";
import * as tui from "@oh-my-pi/pi-tui";

export function promptText(context: ExtensionContext, title: string, secret: boolean, initial = "", help: readonly string[] = []): Promise<string | undefined> {
  const { Input } = tui;
  if (!Input) {
    if (context.mode !== "tui") return Promise.resolve(undefined);
    const heading = help.length ? [title, ...help].join("\n") : title;
    if (!secret && initial) return context.ui.editor(heading, initial);
    const options: NonNullable<Parameters<ExtensionContext["ui"]["input"]>[2]> & { secret: boolean } = { secret };
    return context.ui.input(heading, undefined, options);
  }
  return context.ui.custom<string | undefined>((_host, _theme, _keys, done) => {
    const input = new class extends Input {
      override render(width: number): readonly string[] {
        return [...help.flatMap(line => tui.wrapTextWithAnsi(line, width)), ...super.render(width)];
      }

      override describe(ctx: tui.DescribeContext): tui.NativeNode {
        const field = super.describe(ctx);
        return help.length ? tui.col([...help.map(line => tui.text(line)), field], { gap: "sm" }) : field;
      }
    }();
    input.prompt = `${title}: `;
    input.mask = secret;
    if (!secret && initial) input.setValue(initial);
    const finish = (value: string | undefined) => { input.setValue(""); done(value); };
    input.onSubmit = finish;
    input.onEscape = () => finish(undefined);
    return input;
  }, { overlay: true });
}
