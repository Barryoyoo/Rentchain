import { useTheme } from "next-themes"
import { Toaster as Sonner, toast } from "sonner"

const Toaster = ({
  ...props
}) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card/95 group-[.toaster]:backdrop-blur-md group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-2xl group-[.toaster]:rounded-2xl group-[.toaster]:p-4 group-[.toaster]:border-l-4 transition-all duration-300",
          description: "group-[.toast]:text-muted-foreground font-sans text-xs",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground font-semibold rounded-lg",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground font-semibold rounded-lg",
          error:
            "group-[.toaster]:border-l-amber-500 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-amber-500/10 group-[.toaster]:to-rose-500/5 group-[.toaster]:border-amber-500/20",
          success:
            "group-[.toaster]:border-l-emerald-500 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-emerald-500/10 group-[.toaster]:to-teal-500/5 group-[.toaster]:border-emerald-500/20",
          warning:
            "group-[.toaster]:border-l-yellow-500 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-yellow-500/10 group-[.toaster]:to-amber-500/5 group-[.toaster]:border-yellow-500/20",
          info:
            "group-[.toaster]:border-l-indigo-500 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-indigo-500/10 group-[.toaster]:to-blue-500/5 group-[.toaster]:border-indigo-500/20",
        },
      }}
      {...props} />
  );
}

export { Toaster, toast }
