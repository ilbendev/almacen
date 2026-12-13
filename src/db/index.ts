import type { Repository } from '../lib/repository'
import { DexieRepository } from './dexie-repository'

let repository: Repository | undefined

/** Repositorio de la app: IndexedDB. Los tests inyectan el de memoria. */
export function getRepository(): Repository {
  repository ??= new DexieRepository()
  return repository
}
