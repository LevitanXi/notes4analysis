-- Keep the Markdown intact and let Quarto render the existing proof blocks.
local function is_proof_start(block)
  if block.t ~= "Para" then
    return false
  end
  local first = block.content[1]
  return first and first.t == "Strong" and pandoc.utils.stringify(first) == "Proof."
end

local function fold_labelled_proof(div)
  for index, block in ipairs(div.content) do
    if is_proof_start(block) then
      local proof = pandoc.Blocks({})
      for i = index, #div.content do
        proof:insert(div.content[i])
      end
      local first = proof[1].content
      first:remove(1)
      if first[1] and first[1].t == "Space" then
        first:remove(1)
      end
      if #first == 0 then
        proof:remove(1)
      end
      for i = #div.content, index, -1 do
        div.content:remove(i)
      end
      local callout = quarto.Callout({
        type = "note",
        title = "Proof",
        appearance = "minimal",
        icon = false,
        collapse = true,
        attr = pandoc.Attr("", {"proof-fold"}),
        content = proof
      })
      div.content:insert(callout)
      return div
    end
  end
end

function Theorem(theorem)
  local div = fold_labelled_proof(theorem.div)
  if div then
    theorem.div = div
    return theorem
  end
end

function Pandoc(doc)
  local first = doc.blocks[1]
  if first and first.t == "Header" and first.level == 1 and not doc.meta.title then
    doc.meta.title = pandoc.MetaInlines(first.content)
    doc.blocks[1] = pandoc.Div({}, pandoc.Attr(first.identifier))
    return doc
  end
end
