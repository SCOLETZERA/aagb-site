-- Produto excluído que já teve pedido fica guardado, fora do painel e da vitrine.
ALTER TABLE "Product" ADD COLUMN "deletedAt" TIMESTAMP(3);
