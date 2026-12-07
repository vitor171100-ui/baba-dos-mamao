import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

const LISTA_FORTES = [
  "1. Finalização", "2. Passe", "3. Velocidade", "4. Fôlego", "5. Marcação", "6. Força física",
  "7. Pivô", "8. Drible 1x1", "9. Visão de jogo", "10. Posicionamento",
  "11. Cabeceio", "12. Raça", "13. Chute forte", "14. Armação", "15. Desarme", 
  "16. Domínio", "17. Coletivo", "18. Liderança", "19. Bola parada", "20. Reflexos"
];

const LISTA_FRACOS = [
  "1. Finalização ruim", "2. Erra passes", "3. Lento", "4. Cansa rápido",
  "5. Marcação frouxa", "6. Fraco fisicamente", "7. Ruim de Pivô", "8. Sem drible",
  "9. Visão limitada", "10. Fora de posição", "11. Ruim pelo alto",
  "12. Tira o pé", "13. Chute fraco", "14. Sem criatividade",
  "15. Bote errado", "16. Domínio ruim", "17. Fominha", "18. Calado",
  "19. Bola parada inofensiva", "20. Reflexos lentos"
];

export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);

  const [loginWhats, setLoginWhats] = useState('');
  const [loginSenha, setLoginSenha] = useState('');

  const [nome, setNome] = useState('');
  const [whatsCadastro, setWhatsCadastro] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');
  const [posicao, setPosicao] = useState('Goleiro');
  const [posicaoSecundaria, setPosicaoSecundaria] = useState('Nenhuma');
  
  const [fortes, setFortes] = useState<string[]>([]);
  const [fracos, setFracos] = useState<string[]>([]);

  const toggleForte = (item: string) => {
    if (fortes.includes(item)) setFortes(fortes.filter(i => i !== item));
    else if (fortes.length < 3) setFortes([...fortes, item]);
  };

  const toggleFraco = (item: string) => {
    if (fracos.includes(item)) setFracos(fracos.filter(i => i !== item));
    else if (fracos.length < 3) setFracos([...fracos, item]);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { data, error } = await supabase.rpc('login_jogador', {
      p_whatsapp: loginWhats,
      p_senha: loginSenha
    });

    const usuario = data?.[0];

    if (error || !usuario) {
      alert("Dados incorretos ou jogador não encontrado!");
    } else {
      localStorage.setItem('usuarioLogado', JSON.stringify(usuario));
      if (usuario.perfil === 'DIRETORIA' || usuario.perfil === 'MESTRE') {
        navigate('/diretoria');
      } else {
        navigate('/jogador');
      }
    }
  };

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const { error } = await supabase.from('jogadores').insert([{ 
      nome, 
      whatsapp: whatsCadastro, 
      senha: senhaCadastro, 
      posicao, 
      posicao_secundaria: posicaoSecundaria,
      pontos_fortes: fortes.join(', '), 
      pontos_fracos: fracos.join(', ')
    }]);

    if (error) {
      alert(`Erro: ${error.message}`);
    } else {
      alert("Cadastro realizado com sucesso!");
      setIsLogin(true);
      setNome(''); setWhatsCadastro(''); setSenhaCadastro(''); setFortes([]); setFracos([]); setPosicaoSecundaria('Nenhuma');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 font-sans">
      
      <div className="bg-white rounded-2xl shadow-2xl flex flex-col md:flex-row w-full max-w-5xl overflow-hidden min-h-[650px]">
        
        <div className={`w-full md:w-2/5 bg-[#ea580c] text-white p-10 flex flex-col justify-center items-center text-center transition-all duration-500 ${isLogin ? 'md:order-2' : 'md:order-1'}`}>
          <h2 className="text-4xl font-extrabold mb-4 tracking-tight">Fala, jogador!</h2>
          <p className="text-orange-100 mb-10 text-lg leading-relaxed px-4">
            {isLogin 
              ? "Ainda não fazes parte do melhor baba da região? Insere os teus dados e vem para o campo."
              : "Já tens conta no nosso sistema? Clica no botão abaixo e acede ao teu painel."}
          </p>
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="border-2 border-white text-white hover:bg-white hover:text-[#ea580c] font-bold py-3 px-12 rounded-full transition-all duration-300 uppercase tracking-widest text-sm"
          >
            {isLogin ? 'REGISTAR' : 'FAZER LOGIN'}
          </button>
        </div>

        <div className={`w-full md:w-3/5 p-8 md:p-14 flex flex-col justify-center bg-white relative overflow-hidden ${isLogin ? 'md:order-1' : 'md:order-2'}`}>
          
          <img 
            src="/logo.png" 
            alt="Fundo" 
            className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-[0.03] w-[150%] pointer-events-none" 
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />

          {isLogin ? (
            <div className="w-full max-w-sm mx-auto animate-fade-in relative z-10 flex flex-col items-center">
              <img 
                src="/logo.png" 
                alt="Escudo Baba dos Mamão" 
                className="w-28 h-28 object-contain mb-4" 
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
              <h1 className="text-4xl font-extrabold text-[#001f3f] mb-1">Entrar</h1>
              <p className="text-gray-500 mb-8 text-center">Usa o teu WhatsApp para aceder</p>
              
              <form onSubmit={handleLogin} className="space-y-4 w-full">
                <div>
                  <input 
                    type="text" maxLength={11} value={loginWhats} onChange={(e) => setLoginWhats(e.target.value)} 
                    placeholder="WhatsApp (ex: 77999999999)" required
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-5 py-4 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none transition-all placeholder-gray-400 font-medium"
                  />
                </div>
                <div>
                  <input 
                    type="password" value={loginSenha} onChange={(e) => setLoginSenha(e.target.value)} 
                    placeholder="Senha" required
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-5 py-4 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none transition-all placeholder-gray-400 font-medium"
                  />
                </div>
                <button type="submit" className="w-full bg-[#ea580c] hover:bg-[#c24100] text-white font-bold py-4 px-8 rounded-full transition-all shadow-lg shadow-orange-500/30 transform hover:-translate-y-1 mt-4 text-lg">
                  ENTRAR EM CAMPO
                </button>
              </form>
            </div>
          ) : (
            <div className="w-full mx-auto max-h-[75vh] overflow-y-auto pr-3 custom-scrollbar animate-fade-in relative z-10 flex flex-col items-center">
              <img 
                src="/logo.png" 
                alt="Escudo Baba dos Mamão" 
                className="w-20 h-20 object-contain mb-2" 
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
              <h1 className="text-3xl font-extrabold text-[#001f3f] mb-1">Criar Conta</h1>
              <p className="text-gray-500 mb-6 text-center text-sm">Preenche o teu perfil de atleta</p>

              <form onSubmit={handleCadastro} className="space-y-3 w-full">
                <input 
                  type="text" value={nome} onChange={(e) => setNome(e.target.value)} 
                  placeholder="Nome do Jogador" required 
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none font-medium"
                />
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <input 
                    type="text" maxLength={11} value={whatsCadastro} onChange={(e) => setWhatsCadastro(e.target.value)} 
                    placeholder="WhatsApp (com DDD)" required 
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none font-medium"
                  />
                  <input 
                    type="password" value={senhaCadastro} onChange={(e) => setSenhaCadastro(e.target.value)} 
                    placeholder="Senha" required 
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none font-medium"
                  />
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-500 mb-1 block">Posição Primária</label>
                    <select 
                      value={posicao} onChange={(e) => setPosicao(e.target.value)} 
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none cursor-pointer font-medium"
                    >
                      <option value="Goleiro">🧤 Goleiro</option>
                      <option value="Zagueiro">🛡️ Zagueiro</option>
                      <option value="Lateral">🏃‍♂️ Lateral</option>
                      <option value="Meio-campo">🧠 Meio-campo</option>
                      <option value="Atacante">⚽ Atacante</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="text-xs font-bold text-gray-500 mb-1 block">Secundária (Se precisar)</label>
                    <select 
                      value={posicaoSecundaria} onChange={(e) => setPosicaoSecundaria(e.target.value)} 
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-gray-700 focus:ring-2 focus:ring-[#ea580c] outline-none cursor-pointer font-medium"
                    >
                      <option value="Nenhuma">❌ Nenhuma</option>
                      <option value="Goleiro">🧤 Goleiro</option>
                      <option value="Zagueiro">🛡️ Zagueiro</option>
                      <option value="Lateral">🏃‍♂️ Lateral</option>
                      <option value="Meio-campo">🧠 Meio-campo</option>
                      <option value="Atacante">⚽ Atacante</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm">
                    <p className="text-[11px] text-[#ea580c] font-bold mb-2 uppercase tracking-wider">Pontos Fortes ({fortes.length}/3)</p>
                    <div className="h-32 overflow-y-auto space-y-1.5 pr-2 custom-scrollbar">
                      {LISTA_FORTES.map(item => (
                        <label key={item} className={`flex items-center space-x-2 text-xs cursor-pointer ${!fortes.includes(item) && fortes.length >= 3 ? 'opacity-30' : 'text-gray-600 hover:text-[#ea580c]'}`}>
                          <input type="checkbox" checked={fortes.includes(item)} onChange={() => toggleForte(item)} disabled={!fortes.includes(item) && fortes.length >= 3} className="rounded text-[#ea580c] focus:ring-[#ea580c] w-3.5 h-3.5" />
                          <span>{item.substring(3)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 bg-white border border-gray-200 rounded-xl p-3 shadow-sm">
                    <p className="text-[11px] text-gray-500 font-bold mb-2 uppercase tracking-wider">A Melhorar ({fracos.length}/3)</p>
                    <div className="h-32 overflow-y-auto space-y-1.5 pr-2 custom-scrollbar">
                      {LISTA_FRACOS.map(item => (
                        <label key={item} className={`flex items-center space-x-2 text-xs cursor-pointer ${!fracos.includes(item) && fracos.length >= 3 ? 'opacity-30' : 'text-gray-600 hover:text-gray-900'}`}>
                          <input type="checkbox" checked={fracos.includes(item)} onChange={() => toggleFraco(item)} disabled={!fracos.includes(item) && fracos.length >= 3} className="rounded text-gray-600 focus:ring-gray-500 w-3.5 h-3.5" />
                          <span>{item.substring(3)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <button type="submit" className="w-full bg-[#ea580c] hover:bg-[#c24100] text-white font-bold py-4 px-8 rounded-full transition-all shadow-lg shadow-orange-500/30 transform hover:-translate-y-1 mt-4 text-lg">
                  FINALIZAR REGISTO
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}