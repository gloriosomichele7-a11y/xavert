import { RawImage } from "../assets/js/vendor/@huggingface-transformers@3.7.6/transformers.mjs";
export { RawImage };
export const env = {};
export async function pipeline() {
  return async ({width,height}) => {
    const mask = new Uint8ClampedArray(width*height);
    for(let i=0;i<mask.length;i++) if(i%width < width/2) mask[i]=255;
    return new RawImage(mask,width,height,1);
  };
}
