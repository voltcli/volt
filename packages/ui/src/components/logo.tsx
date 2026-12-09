import { type ComponentProps } from "solid-js"

export const Mark = (props: { class?: string }) => {
  return (
    <svg
      data-component="logo-mark"
      classList={{ [props.class ?? ""]: !!props.class }}
      viewBox="0 0 16 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path data-slot="logo-logo-mark-shadow" d="M12 4L6 11H9L8 16L14 9H11Z" fill="var(--icon-weak-base)" />
      <path data-slot="logo-logo-mark-bolt" d="M13 1L3 12H9L7 19L16 8H10Z" fill="var(--icon-strong-base)" />
    </svg>
  )
}

export const Splash = (props: Pick<ComponentProps<"svg">, "ref" | "class">) => {
  return (
    <svg
      ref={props.ref}
      data-component="logo-splash"
      classList={{ [props.class ?? ""]: !!props.class }}
      viewBox="0 0 80 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M52 18L24 48H42L36 78L58 46H46Z" fill="var(--icon-base)" />
      <path d="M60 4L12 54H42L32 96L72 40H46Z" fill="var(--icon-strong-base)" />
    </svg>
  )
}

export const Logo = (props: { class?: string }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 234 42"
      fill="none"
      classList={{ [props.class ?? ""]: !!props.class }}
    >
      <g>
        <path d="M20 6L10 20H17L13 32L24 18H18Z" fill="var(--icon-weak-base)" />
        <path d="M22 1L4 24H16L10 41L30 16H18Z" fill="var(--icon-base)" />
        <path d="M54 6H74L82 25L90 6H110L92 36H72Z" fill="var(--icon-base)" />
        <path d="M116 6H156V36H116V6ZM124 14V28H148V14H124Z" fill="var(--icon-base)" fill-rule="evenodd" />
        <path d="M162 6H180V28H196V36H162Z" fill="var(--icon-base)" />
        <path d="M202 6H234V24H222V36H214V24H202Z" fill="var(--icon-base)" />
      </g>
    </svg>
  )
}
