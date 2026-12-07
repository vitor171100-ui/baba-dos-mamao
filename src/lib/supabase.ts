import { createClient } from '@supabase/supabase-js'

// Substitua pelas chaves reais que você copiou do painel do Supabase
const supabaseUrl = 'https://akcneibpwpftdxvlhinm.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFrY25laWJwd3BmdGR4dmxoaW5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0NDQ3ODUsImV4cCI6MjEwODAyMDc4NX0.xVPSAK43gVdCbObnfM86z4Qpy7eHgT5mmLsYLvt9u7Q'

export const supabase = createClient(supabaseUrl, supabaseKey)