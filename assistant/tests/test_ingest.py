#!/usr/bin/env python3
"""Tests de la lógica pura de la ingesta del asistente (sin red).

Ejecutar desde la raíz del repo:
    python3 -m unittest discover -s assistant/tests -p 'test_*.py'
"""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ingest_knowledge as ing


class TestCleanText(unittest.TestCase):
    def test_vacio(self):
        self.assertEqual(ing.clean_text(""), "")

    def test_colapsa_espacios(self):
        self.assertEqual(ing.clean_text("  hola   mundo  "), "hola mundo")

    def test_quita_nulos(self):
        self.assertEqual(ing.clean_text("a\x00b"), "a b")

    def test_colapsa_saltos(self):
        self.assertEqual(ing.clean_text("l1\n\n\n\nl2"), "l1\n\nl2")

    def test_quita_char_reemplazo(self):
        self.assertEqual(ing.clean_text("x\ufffdy"), "xy")


class TestIsUsable(unittest.TestCase):
    def test_corto(self):
        self.assertFalse(ing.is_usable("corto"))

    def test_texto_normal(self):
        self.assertTrue(ing.is_usable("a" * 40))

    def test_solo_digitos(self):
        self.assertFalse(ing.is_usable("1" * 40))

    def test_corrupto(self):
        self.assertFalse(ing.is_usable("\x00" * 50))

    def test_frase(self):
        self.assertTrue(
            ing.is_usable("Esta es una frase de prueba con longitud suficiente.")
        )


class TestChunkText(unittest.TestCase):
    def test_parrafo_simple(self):
        self.assertEqual(
            ing.chunk_text("x" * 40, "src"), [{"text": "x" * 40, "source": "src"}]
        )

    def test_descarta_corto(self):
        self.assertEqual(ing.chunk_text("corto", "src"), [])

    def test_parte_parrafo_largo(self):
        t = ("Una frase suficientemente larga para el test. " * 5).strip()
        out = ing.chunk_text(t, "s", max_len=60)
        self.assertGreaterEqual(len(out), 2)
        self.assertTrue(all(c["source"] == "s" for c in out))


class TestParseFuentes(unittest.TestCase):
    def test_parsea_urls_y_tipo(self):
        content = (
            '- url: "https://a.example/x"\n'
            "  tipo: web\n"
            '- url: "https://b.example/y"\n'
            "  tipo: youtube\n"
        )
        with tempfile.NamedTemporaryFile(
            "w", suffix=".md", delete=False, encoding="utf-8"
        ) as fh:
            fh.write(content)
            path = fh.name
        try:
            out = ing.parse_fuentes_md(path)
        finally:
            os.unlink(path)
        self.assertEqual(
            out,
            [
                {"url": "https://a.example/x", "type": "web"},
                {"url": "https://b.example/y", "type": "youtube"},
            ],
        )


if __name__ == "__main__":
    unittest.main()
