type LegalSectionProps = {
  title: string;
  children: React.ReactNode;
};

// Gives each numbered policy topic the same heading and readable body spacing.
export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-8">
      <h2 className="text-xl text-foreground md:text-2xl">{title}</h2>
      <div className="flex flex-col gap-3 text-base leading-7 text-secondary [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        {children}
      </div>
    </section>
  );
}

type LegalLinkProps = {
  href: string;
  children: React.ReactNode;
};

// Marks links inside policy text clearly, since global anchor styles remove underlines.
export function LegalTextLink({ href, children }: LegalLinkProps) {
  const isExternal = href.startsWith("http");
  return (
    <a
      href={href}
      className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
    </a>
  );
}
