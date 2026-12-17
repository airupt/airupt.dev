import { decodeGtn } from '../formats/gtn.js'
import { decodePlantModel } from '../formats/plant-model.js'
import { decodePlantTile } from '../formats/plant-tile.js'

export const DECODERS = {
  gtn: decodeGtn,
  plantMesh: decodePlantModel,
  plantTile: decodePlantTile
}
