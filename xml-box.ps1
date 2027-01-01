param([string]$Path)
$ErrorActionPreference='Stop'
$reader=[System.Xml.XmlReader]::Create($Path)
$doc=New-Object System.Xml.XmlDocument
try{$doc.Load($reader)}finally{$reader.Dispose()}
$result=@{}
foreach($side in 'local','road'){
 $rows=foreach($item in $doc.ClubsGameStatsModel.$side.Players.ClubPersonGameStatsModel){
  $stats=@{}
  foreach($child in $item.Stats.ChildNodes){
   $key=$child.LocalName.Substring(0,1).ToLowerInvariant()+$child.LocalName.Substring(1)
   if($child.InnerText -match '^-?\d+$'){$stats[$key]=[int]$child.InnerText}
  }
  $stats.startFive=$item.Stats.StartFive -eq 'true'
  @{player=@{person=@{code=$item.Player.Person.Code};dorsal=$item.Player.Dorsal;club=@{code=$item.Player.Club.Code};season=@{year=$item.Player.Season.Year}};stats=$stats}
 }
 $result[$side]=@{players=@($rows)}
}
$result | ConvertTo-Json -Compress -Depth 9
