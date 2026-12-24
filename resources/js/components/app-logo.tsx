export default function AppLogo() {
    return (
        <>
            <div className="elmuza-mark" aria-hidden="true">
                {Array.from({ length: 8 }, (_, index) => (
                    <span
                        key={index}
                        style={{ transform: `rotate(${index * 45}deg)` }}
                    />
                ))}
            </div>
            <span className="text-[25px] font-extrabold tracking-[-0.055em] text-foreground group-data-[collapsible=icon]:hidden">
                ElMuza
            </span>
        </>
    );
}
