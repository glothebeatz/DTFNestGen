import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Crown, Zap, Target, Clock, X } from "lucide-react";
import type { AlgorithmComparison } from "@/types/dtf";

interface AlgorithmComparisonProps {
  comparison: AlgorithmComparison;
  onClose: () => void;
  onSelectResult: (algorithmValue: string, placements: any[]) => void;
}

export default function AlgorithmComparisonDisplay({ 
  comparison, 
  onClose, 
  onSelectResult 
}: AlgorithmComparisonProps) {
  const formatTime = (ms: number) => {
    return ms < 1 ? '<1ms' : `${ms.toFixed(1)}ms`;
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  const getBadgeForResult = (result: any) => {
    const badges = [];
    
    if (result.algorithm === comparison.bestByUtilization.algorithm) {
      badges.push(<Badge key="util" variant="default" className="bg-blue-500"><Target className="w-3 h-3 mr-1" />Best Utilization</Badge>);
    }
    
    if (result.algorithm === comparison.bestByEfficiency.algorithm) {
      badges.push(<Badge key="eff" variant="default" className="bg-green-500"><Crown className="w-3 h-3 mr-1" />Most Efficient</Badge>);
    }
    
    if (result.algorithm === comparison.fastest.algorithm) {
      badges.push(<Badge key="fast" variant="default" className="bg-purple-500"><Zap className="w-3 h-3 mr-1" />Fastest</Badge>);
    }
    
    return badges;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-foreground">Algorithm Comparison</h2>
              <p className="text-muted-foreground mt-1">
                Performance analysis of all three nesting algorithms
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} data-testid="button-close-comparison">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Best Utilization */}
            <Card className="border-blue-200 dark:border-blue-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center text-blue-600 dark:text-blue-400">
                  <Target className="w-4 h-4 mr-2" />
                  Best Utilization
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="font-semibold">{comparison.bestByUtilization.algorithmName}</p>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {formatPercentage(comparison.bestByUtilization.efficiency.utilization)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {comparison.bestByUtilization.placements.length} designs placed
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Most Efficient */}
            <Card className="border-green-200 dark:border-green-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center text-green-600 dark:text-green-400">
                  <Crown className="w-4 h-4 mr-2" />
                  Most Efficient
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="font-semibold">{comparison.bestByEfficiency.algorithmName}</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {formatCurrency(comparison.bestByEfficiency.efficiency.savings)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    savings compared to waste
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Fastest */}
            <Card className="border-purple-200 dark:border-purple-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center text-purple-600 dark:text-purple-400">
                  <Zap className="w-4 h-4 mr-2" />
                  Fastest
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="font-semibold">{comparison.fastest.algorithmName}</p>
                  <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {formatTime(comparison.fastest.executionTime)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    execution time
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Separator className="my-6" />

          {/* Detailed Results */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Detailed Results</h3>
            
            {comparison.results.map((result, index) => (
              <Card key={result.algorithm} className="border border-border">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg">{result.algorithmName}</CardTitle>
                      <div className="flex gap-2">
                        {getBadgeForResult(result)}
                      </div>
                    </div>
                    <Button 
                      size="sm"
                      onClick={() => onSelectResult(result.algorithm, result.placements)}
                      data-testid={`button-select-${result.algorithm}`}
                    >
                      Use This Result
                    </Button>
                  </div>
                  <CardDescription>
                    Execution time: {formatTime(result.executionTime)} • 
                    {result.placements.length} designs placed
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Utilization</p>
                      <p className="text-lg font-semibold">{formatPercentage(result.efficiency.utilization)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Material Cost</p>
                      <p className="text-lg font-semibold">{formatCurrency(result.efficiency.materialCost)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Waste Cost</p>
                      <p className="text-lg font-semibold text-red-600 dark:text-red-400">
                        {formatCurrency(result.efficiency.wasteCost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Savings</p>
                      <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                        {formatCurrency(result.efficiency.savings)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mt-6 pt-4 border-t border-border">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Close Comparison
            </Button>
            <Button 
              onClick={() => onSelectResult(comparison.bestByUtilization.algorithm, comparison.bestByUtilization.placements)}
              className="flex-1"
              data-testid="button-use-best"
            >
              Use Best Result ({comparison.bestByUtilization.algorithmName})
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}