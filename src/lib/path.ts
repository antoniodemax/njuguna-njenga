import { createContext, useContext } from 'react'

export const PathContext = createContext('/')

/** The path of the page being shown, without a trailing slash. */
export const usePath = () => useContext(PathContext)
