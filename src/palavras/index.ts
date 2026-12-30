import type { Categoria } from '../jogo/tipos'
import comidas from './comidas.json'
import doces from './doces.json'
import animais from './animais.json'
import lugares from './lugares.json'
import viagem from './viagem.json'
import casa from './casa.json'
import profissoes from './profissoes.json'
import telas from './telas.json'
import personagens from './personagens.json'
import musica from './musica.json'
import esportes from './esportes.json'
import brasil from './brasil.json'
import escola from './escola.json'
import tecnologia from './tecnologia.json'
import vergonha from './vergonha.json'
import infancia from './infancia.json'

export const BANCO: Categoria[] = [
  comidas, doces, animais, lugares, viagem, casa, profissoes, telas,
  personagens, musica, esportes, brasil, escola, tecnologia, vergonha, infancia,
]
export const IDS = BANCO.map((c) => c.id)
