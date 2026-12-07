import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Header } from "@/components/Header";

describe("Header de la landing", () => {
  it("el botón Acceder de la barra lleva a la aplicación", () => {
    render(<Header />);

    const acceder = screen.getByRole("link", { name: "Acceder" });

    expect(acceder.getAttribute("href")).toBe("/app");
  });

  it("el botón Acceder del menú móvil también lleva a la aplicación", () => {
    render(<Header />);

    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));

    const enlaces = screen.getAllByRole("link", { name: "Acceder" });
    expect(enlaces).toHaveLength(2);
    for (const enlace of enlaces) {
      expect(enlace.getAttribute("href")).toBe("/app");
    }
  });
});
