// Oculta los textos flotantes del mundo (letreros de máquinas y puestos, pantallas con texto, etiquetas, bandera) mientras dura el
// momento de luz nueva, y los devuelve igual al terminar. Solo toca `visible`: no cambia su estado.
// Cuenta como texto flotante: un Sprite, o un objeto cuya textura lleva `userData.floatingText` (la marcan quienes dibujan el texto).
// Lo que cuelga de un objeto con `userData.keepFloating` (el avatar y sus rasgos de luz) no se toca.

function isFloatingText(object) {
  if (object.isSprite) return true;
  const material = object.material;
  if (!material) return false;
  return (Array.isArray(material) ? material : [material]).some((m) => m?.map?.userData?.floatingText === true);
}

/**
 * @param {import('three').Object3D} root
 * @returns {{ restore: () => void, enforce: () => void, count: number }}
 */
export function hideFloatingText(root) {
  const hidden = [];
  const walk = (object) => {
    if (object.userData?.keepFloating) return;
    if (object.visible && isFloatingText(object)) { object.visible = false; hidden.push(object); }
    for (const child of object.children) walk(child);
  };
  walk(root);
  return {
    /** Por si algún juego vuelve a encender uno durante el momento. */
    enforce() { for (const object of hidden) object.visible = false; },
    restore() { for (const object of hidden) object.visible = true; hidden.length = 0; },
    get count() { return hidden.length; },
  };
}
