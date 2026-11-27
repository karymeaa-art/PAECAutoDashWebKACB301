import { Component } from 'react'

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('AutoDash encontró un error de renderizado:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <article className="module-error" role="alert">
          <strong>{this.props.title || 'Este módulo no pudo cargarse'}</strong>
          <p>Puedes continuar usando los demás módulos.</p>
          <button type="button" onClick={() => this.setState({ error: null })}>
            Intentar de nuevo
          </button>
        </article>
      )
    }

    return this.props.children
  }
}

export default AppErrorBoundary
