function Footer() {
  return (
    <footer className="border-t border-outline/30 bg-surface-low">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-6 py-8 text-sm text-on-surface-variant sm:flex-row sm:items-center sm:justify-between md:px-10 lg:px-16">
        <p className="font-medium text-on-surface">Tomatorch</p>
        <p>Alat bantu klasifikasi, bukan diagnosis akhir.</p>
      </div>
    </footer>
  );
}

export default Footer;
